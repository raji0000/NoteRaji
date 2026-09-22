<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreNoteRequest;
use App\Http\Requests\UpdateNoteRequest;
use App\Models\ActivityLog;
use App\Models\Note;
use App\Services\NoteSimilarityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NoteController extends Controller
{
    // GET /api/notes?archived=0|1|all&favorite=1&folder_id=&tag_id=
    // Default hides archived notes (Archive page uses archived=1).
    public function index(Request $request): JsonResponse
    {
        // NOTE: cannot use ->when() for the archived filter because the
        // default value '0' is falsy and `when` would skip it, leaking
        // archived notes into the default list.
        $query = Note::ownedBy($request->user()->id)->with(['folder', 'tags']);

        $archived = $request->query('archived', '0');
        if ($archived !== 'all') {
            $query->where('is_archived', $archived === '1');
        }

        $notes = $query
            ->when($request->query('favorite'), fn ($q) => $q->where('is_favorite', true))
            ->when($request->query('folder_id'), fn ($q, $id) => $q->where('folder_id', $id))
            ->when($request->query('tag_id'), fn ($q, $id) => $q->whereHas('tags', fn ($t) => $t->where('tags.id', $id)))
            ->latest('updated_at')
            ->paginate(15);

        return response()->json($notes);
    }

    // POST /api/notes
    public function store(StoreNoteRequest $request, NoteSimilarityService $similarities): JsonResponse
    {
        // Transactional: a failure while syncing tags must not leave an
        // orphaned note behind (that is exactly what the tag_ids bug did —
        // every failed save still wrote a row).
        $note = DB::transaction(function () use ($request) {
            $note = Note::create([
                ...$request->safe()->except(['tag_ids']),
                'user_id' => $request->user()->id,
            ]);

            if ($request->has('tag_ids')) {
                $note->tags()->sync($request->validated()['tag_ids'] ?? []);
            }

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'note_created',
                'note_id' => $note->id,
            ]);

            return $note;
        });

        $similarities->refreshForNote($note, $request->user()->id);

        return response()->json(['note' => $note->load(['folder', 'tags'])], 201);
    }

    // GET /api/notes/{id}
    // NOTE: ownedBy()->findOrFail() returns 404 for other users' notes
    // instead of 403, so User A cannot even confirm User B's note IDs exist.
    public function show(Request $request, int $id): JsonResponse
    {
        $note = Note::ownedBy($request->user()->id)->with(['folder', 'tags'])->findOrFail($id);

        return response()->json(['note' => $note]);
    }

    // PUT /api/notes/{id}
    public function update(UpdateNoteRequest $request, int $id, NoteSimilarityService $similarities): JsonResponse
    {
        $note = Note::ownedBy($request->user()->id)->findOrFail($id);

        DB::transaction(function () use ($request, $note) {
            $note->update($request->safe()->except(['tag_ids']));

            if ($request->has('tag_ids')) {
                $note->tags()->sync($request->validated()['tag_ids'] ?? []);
            }

            ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => 'note_updated',
                'note_id' => $note->id,
            ]);
        });

        $similarities->refreshForNote($note->fresh(), $request->user()->id);

        return response()->json(['note' => $note->fresh()->load(['folder', 'tags'])]);
    }

    // DELETE /api/notes/{id}
    public function destroy(Request $request, int $id, NoteSimilarityService $similarities): JsonResponse
    {
        $note = Note::ownedBy($request->user()->id)->findOrFail($id);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'note_deleted',
            'note_id' => $note->id,
        ]);

        $similarities->forgetForNote($note->id);
        $note->delete(); // log's note_id becomes NULL via nullOnDelete

        return response()->json(['message' => 'Note deleted.']);
    }

    // POST /api/notes/{id}/favorite  &  /unfavorite
    public function favorite(Request $request, int $id): JsonResponse
    {
        return $this->setFavorite($request, $id, true);
    }

    public function unfavorite(Request $request, int $id): JsonResponse
    {
        return $this->setFavorite($request, $id, false);
    }

    // POST /api/notes/{id}/archive  &  /restore
    public function archive(Request $request, int $id): JsonResponse
    {
        return $this->setArchived($request, $id, true);
    }

    public function restore(Request $request, int $id): JsonResponse
    {
        return $this->setArchived($request, $id, false);
    }

    private function setFavorite(Request $request, int $id, bool $value): JsonResponse
    {
        $note = Note::ownedBy($request->user()->id)->findOrFail($id);
        $note->update(['is_favorite' => $value]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => $value ? 'note_favorited' : 'note_unfavorited',
            'note_id' => $note->id,
        ]);

        return response()->json(['note' => $note->fresh()->load(['folder', 'tags'])]);
    }

    private function setArchived(Request $request, int $id, bool $value): JsonResponse
    {
        $note = Note::ownedBy($request->user()->id)->findOrFail($id);
        $note->update(['is_archived' => $value]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => $value ? 'note_archived' : 'note_restored',
            'note_id' => $note->id,
        ]);

        return response()->json(['note' => $note->fresh()->load(['folder', 'tags'])]);
    }
}
