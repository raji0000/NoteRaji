<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

// Thin HTTP client for the Python FastAPI NLP service.
// All methods fail OPEN (return [] / null) so notes/search keep working
// even when the NLP container is down — the frontend shows keyword mode
// or hides the related section instead of 500ing.
class NlpService
{
    private function base(): string
    {
        return rtrim(config('services.nlp.url', env('NLP_SERVICE_URL', 'http://nlp-service:8001')), '/');
    }

    private function threshold(): float
    {
        return (float) env('NLP_DUPLICATE_THRESHOLD', 0.75);
    }

    private function post(string $path, array $payload): ?array
    {
        try {
            $res = Http::timeout(8)->post($this->base().$path, $payload);
            if ($res->successful()) {
                return $res->json();
            }
            Log::warning('NLP service non-2xx', ['path' => $path, 'status' => $res->status()]);
        } catch (\Throwable $e) {
            Log::warning('NLP service unreachable', ['path' => $path, 'error' => $e->getMessage()]);
        }

        return null;
    }

    public function healthy(): bool
    {
        try {
            return Http::timeout(3)->get($this->base().'/health')->successful();
        } catch (\Throwable) {
            return false;
        }
    }

    /** @param  array<int,array{id,title,text}>  $docs */
    public function search(string $query, array $docs, int $topK = 15): ?array
    {
        return $this->post('/search', ['query' => $query, 'documents' => $docs, 'top_k' => $topK]);
    }

    /** @param  array{id,title,text}  $target  $candidates same shape */
    public function related(array $target, array $candidates, int $topK = 5): ?array
    {
        return $this->post('/similarity', [
            'target' => $target, 'candidates' => $candidates, 'top_k' => $topK,
        ]);
    }

    public function duplicateCheck(string $title, string $content, array $existing, ?float $threshold = null, mixed $excludeId = null): ?array
    {
        return $this->post('/duplicate-check', [
            'title' => $title,
            'content' => $content,
            'existing' => $existing,
            'threshold' => $threshold ?? $this->threshold(),
            'exclude_id' => $excludeId,
        ]);
    }

    public function keywords(string $title, string $content, int $topN = 8): ?array
    {
        return $this->post('/keywords', ['title' => $title, 'content' => $content, 'top_n' => $topN]);
    }

    public function duplicateThreshold(): float
    {
        return $this->threshold();
    }
}
