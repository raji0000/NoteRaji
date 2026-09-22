<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Note;
use App\Services\NlpService;
use App\Services\NoteSimilarityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// Phases 11/12/13: related notes, duplicate detection, keyword extraction.
// Every method scopes to ownedBy(user) first — User A never sees User B's
// vectors, titles, or scores. NLP service only receives the caller's notes.
class NlpController extends Controller
{
    // GET /api/notes/{id}/related?limit=5
    public function related(Request $request, int $id, NlpService $nlp, NoteSimilarityService $similarities): JsonResponse
    {
        $note = Note::ownedBy($request->user()->id)->findOrFail($id);

        $candidates = Note::ownedBy($request->user()->id)
            ->where('id', '!=', $note->id)
            ->where('is_archived', false)
            ->limit(200)
            ->get(['id', 'title', 'content']);

        $res = $nlp->related(
            ['id' => $note->id, 'title' => $note->title, 'text' => $note->content],
            $candidates->map(fn ($n) => ['id' => $n->id, 'title' => $n->title, 'text' => $n->content])->all(),
            min((int) $request->query('limit', 5), 10)
        );

        $results = $res['results'] ?? [];

        // Cache top pairs in note_similarity for the analytics dashboard.
        // If NLP is down, keep the previous cache instead of clearing it.
        if (! empty($results)) {
            $similarities->refreshOutgoingCache($note->id, $results);
        }

        ActivityLog::create([
            'user_id' => $request->user()->id, 'action' => 'viewed_related', 'note_id' => $note->id,
        ]);

        return response()->json([
            'note_id' => $note->id,
            'nlp_available' => $res !== null,
            'data' => $results,
        ]);
    }

    // POST /api/notes/check-duplicate {title, content, exclude_id?}
    public function checkDuplicate(Request $request, NlpService $nlp): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'exclude_id' => ['sometimes', 'integer'],
            'threshold' => ['sometimes', 'numeric', 'min:0', 'max:1'],
        ]);

        $query = Note::ownedBy($request->user()->id)->where('is_archived', false);
        if (! empty($validated['exclude_id'])) {
            $query->where('id', '!=', $validated['exclude_id']);
        }
        $existing = $query->limit(200)->get(['id', 'title', 'content']);

        $res = $nlp->duplicateCheck(
            $validated['title'],
            $validated['content'],
            $existing->map(fn ($n) => ['id' => $n->id, 'title' => $n->title, 'text' => $n->content])->all(),
            $validated['threshold'] ?? null,
            $validated['exclude_id'] ?? null
        );

        return response()->json($res ?? [
            'is_duplicate' => false,
            'threshold' => $nlp->duplicateThreshold(),
            'matches' => [],
            'nlp_available' => false,
        ]);
    }

    // GET /api/notes/{id}/keywords?top_n=8
    public function keywords(Request $request, int $id, NlpService $nlp): JsonResponse
    {
        $note = Note::ownedBy($request->user()->id)->findOrFail($id);
        $res = $nlp->keywords($note->title, $note->content, min((int) $request->query('top_n', 8), 20));

        return response()->json([
            'note_id' => $note->id,
            'nlp_available' => $res !== null,
            'keywords' => $res['keywords'] ?? [],
        ]);
    }
}
