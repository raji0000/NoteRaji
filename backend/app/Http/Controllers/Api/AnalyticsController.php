<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Folder;
use App\Models\Note;
use App\Models\NoteSimilarity;
use App\Models\SearchHistory;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Phase 14: analytics + reporting. All counts scoped to the caller.
class AnalyticsController extends Controller
{
    // GET /api/analytics
    public function index(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $totalNotes = Note::ownedBy($userId)->count();
        $favoriteNotes = Note::ownedBy($userId)->where('is_favorite', true)->count();
        $archivedNotes = Note::ownedBy($userId)->where('is_archived', true)->count();

        $notesByFolder = Folder::where('user_id', $userId)
            ->withCount(['notes' => fn ($q) => $q->where('user_id', $userId)])
            ->get(['id', 'name'])
            ->map(fn ($f) => ['name' => $f->name, 'count' => $f->notes_count]);

        $mostUsedTags = Tag::where('tags.user_id', $userId)
            ->leftJoin('note_tag', 'tags.id', '=', 'note_tag.tag_id')
            ->leftJoin('notes', function ($j) use ($userId) {
                $j->on('notes.id', '=', 'note_tag.note_id')->where('notes.user_id', $userId);
            })
            ->groupBy('tags.id', 'tags.name')
            ->select('tags.name', DB::raw('COUNT(notes.id) as count'))
            ->orderByDesc('count')
            ->limit(10)
            ->get();

        $notesOverTime = Note::ownedBy($userId)
            ->select(DB::raw("DATE(created_at) as date"), DB::raw('COUNT(*) as count'))
            ->groupBy('date')
            ->orderBy('date')
            ->limit(30)
            ->get();

        $recentSearches = SearchHistory::where('user_id', $userId)
            ->latest('id')->limit(10)->get(['query', 'created_at']);

        $similarPairs = NoteSimilarity::whereHas('note', fn ($q) => $q->where('user_id', $userId))
            ->count();
        $duplicatePairs = NoteSimilarity::whereHas('note', fn ($q) => $q->where('user_id', $userId))
            ->where('similarity_score', '>=', 0.75)
            ->count();

        $recentActivity = ActivityLog::where('user_id', $userId)
            ->latest('id')->limit(15)->get(['action', 'note_id', 'created_at']);

        return response()->json([
            'totals' => [
                'notes' => $totalNotes,
                'folders' => Folder::where('user_id', $userId)->count(),
                'tags' => Tag::where('user_id', $userId)->count(),
                'favorites' => $favoriteNotes,
                'archived' => $archivedNotes,
            ],
            'notes_by_folder' => $notesByFolder,
            'most_used_tags' => $mostUsedTags,
            'notes_over_time' => $notesOverTime,
            'recent_searches' => $recentSearches,
            'similar_pairs' => $similarPairs,
            'duplicate_pairs' => $duplicatePairs,
            'recent_activity' => $recentActivity,
        ]);
    }
}
