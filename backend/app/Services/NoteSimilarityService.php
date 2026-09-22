<?php

namespace App\Services;

use App\Models\Note;
use App\Models\NoteSimilarity;

// Maintains the note_similarity cache used by related notes and analytics.
// Controllers call this after note writes so the cache does not drift.
class NoteSimilarityService
{
    public function __construct(private readonly NlpService $nlp)
    {
    }

    /**
     * Refresh the similarity cache for one note using the current owner scope.
     *
     * @return array<int, array{id:int|string,title:string,score:float}>
     */
    public function refreshForNote(Note $note, int $userId, int $topK = 5): array
    {
        $this->forgetForNote($note->id);

        $candidates = Note::ownedBy($userId)
            ->where('id', '!=', $note->id)
            ->where('is_archived', false)
            ->limit(200)
            ->get(['id', 'title', 'content'])
            ->map(fn (Note $candidate) => [
                'id' => $candidate->id,
                'title' => $candidate->title,
                'text' => $candidate->content,
            ])
            ->all();

        $response = $this->nlp->related(
            ['id' => $note->id, 'title' => $note->title, 'text' => $note->content],
            $candidates,
            $topK
        );

        $results = $response['results'] ?? [];

        if ($results === []) {
            $this->forgetForNote($note->id);

            return [];
        }

        $this->refreshOutgoingCache($note->id, $results);

        return $results;
    }

    /**
     * Replace the cache rows for a note with the provided similarity results.
     *
     * @param  array<int, array{id:int|string,title:string,score:float}>  $results
     */
    public function refreshOutgoingCache(int $noteId, array $results): void
    {
        NoteSimilarity::where('note_id', $noteId)->delete();

        foreach (array_slice($results, 0, 5) as $result) {
            NoteSimilarity::create([
                'note_id' => $noteId,
                'related_note_id' => $result['id'],
                'similarity_score' => $result['score'],
            ]);
        }
    }

    public function forgetForNote(int $noteId): void
    {
        NoteSimilarity::where('note_id', $noteId)->delete();
        NoteSimilarity::where('related_note_id', $noteId)->delete();
    }
}