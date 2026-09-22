<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Note;
use App\Models\SearchHistory;
use App\Services\NlpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    // GET /api/search?q=...&mode=keyword|intelligent&archived=&folder_id=&tag_id=
    //
    // keyword (Phase 7): LIKE on title+content, newest first.
    // intelligent (Phase 10): same candidate set -> FastAPI TF-IDF ranking
    //   by cosine similarity; falls back to keyword when NLP is down.
    public function index(Request $request, NlpService $nlp): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['required', 'string', 'min:1', 'max:255'],
            'mode' => ['sometimes', 'in:keyword,intelligent'],
            'archived' => ['sometimes', 'in:0,1,all'],
            'folder_id' => ['sometimes', 'integer'],
            'tag_id' => ['sometimes', 'integer'],
        ]);

        $q = trim($validated['q']);
        $userId = $request->user()->id;

        // Log every search for the analytics dashboard (Phase 14).
        SearchHistory::create(['user_id' => $userId, 'query' => $q]);
        ActivityLog::create(['user_id' => $userId, 'action' => 'search']);

        // LIKE pattern: escape % _ \ so "100%" doesn't become a wildcard.
        $like = '%'.addcslashes($q, '%_\\').'%';

        $query = Note::ownedBy($userId)
            ->with(['folder', 'tags'])
            ->where(function ($w) use ($like) {
                // PostgreSQL uses ILIKE for case-insensitive match;
                // SQLite/MySQL fall back to LIKE.
                $op = Note::query()->getConnection()->getDriverName() === 'pgsql' ? 'ilike' : 'like';
                $w->where('title', $op, $like)->orWhere('content', $op, $like);
            });

        $archived = $validated['archived'] ?? '0';
        if ($archived !== 'all') {
            $query->where('is_archived', $archived === '1');
        }
        if (! empty($validated['folder_id'])) {
            $query->where('folder_id', $validated['folder_id']);
        }
        if (! empty($validated['tag_id'])) {
            $query->whereHas('tags', fn ($t) => $t->where('tags.id', $validated['tag_id']));
        }

        $notes = $query->latest('updated_at')->paginate(15);

        $mode = $validated['mode'] ?? 'keyword';
        $nlpAvailable = $nlp->healthy();

        // Intelligent path: rank the SAME user-scoped candidate set with
        // TF-IDF cosine. Cap candidates at 200 for NLP latency.
        if ($mode === 'intelligent') {
            $candidates = (clone $query)->limit(200)->get(['id', 'title', 'content']);
            $docs = $candidates->map(fn ($n) => [
                'id' => $n->id, 'title' => $n->title, 'text' => $n->content,
            ])->all();
            $ranked = $nlp->search($q, $docs, 15);

            if ($ranked && ! empty($ranked['results'])) {
                $byId = $query->get()->keyBy('id');
                $data = [];
                foreach ($ranked['results'] as $r) {
                    if (isset($byId[$r['id']])) {
                        $item = $byId[$r['id']]->toArray();
                        $item['similarity'] = $r['score'];
                        $data[] = $item;
                    }
                }

                return response()->json([
                    'query' => $q,
                    'mode' => 'intelligent',
                    'nlp_available' => true,
                    'total' => count($data),
                    'data' => $data,
                    'meta' => ['current_page' => 1, 'last_page' => 1, 'per_page' => 15],
                ]);
            }

            // Fall through to keyword results when NLP is down/empty.
            $mode = 'keyword (intelligent unavailable)';
        }

        return response()->json([
            'query' => $q,
            'mode' => $mode,
            'nlp_available' => $nlpAvailable,
            'total' => $notes->total(),
            'data' => $notes->items(),
            'meta' => [
                'current_page' => $notes->currentPage(),
                'last_page' => $notes->lastPage(),
                'per_page' => $notes->perPage(),
            ],
        ]);
    }

    // GET /api/search/history — recent queries for autocomplete/analytics.
    public function history(Request $request): JsonResponse
    {
        $items = SearchHistory::where('user_id', $request->user()->id)
            ->latest('id')
            ->limit(20)
            ->get(['id', 'query', 'created_at']);

        return response()->json(['data' => $items]);
    }
}
