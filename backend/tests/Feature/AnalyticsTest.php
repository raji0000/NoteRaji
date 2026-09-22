<?php

namespace Tests\Feature;

use App\Models\Folder;
use App\Models\Note;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Phase 14 tests: analytics aggregates are per-user and complete.
class AnalyticsTest extends TestCase
{
    use RefreshDatabase;

    private function authHeaders(User $user): array
    {
        $this->app['auth']->forgetGuards();

        return ['Authorization' => "Bearer {$user->createToken('test')->plainTextToken}"];
    }

    public function test_analytics_returns_user_scoped_totals(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $folder = Folder::create(['user_id' => $a->id, 'name' => 'Code']);
        $tag = Tag::create(['user_id' => $a->id, 'name' => 'python']);
        $note = Note::create(['user_id' => $a->id, 'folder_id' => $folder->id, 'title' => 'T', 'content' => 'C', 'is_favorite' => true]);
        $note->tags()->attach($tag->id);
        Note::create(['user_id' => $b->id, 'title' => 'Other', 'content' => 'secret']);

        $res = $this->getJson('/api/analytics', $this->authHeaders($a))->assertOk();

        $this->assertSame(1, $res->json('totals.notes'));
        $this->assertSame(1, $res->json('totals.folders'));
        $this->assertSame(1, $res->json('totals.tags'));
        $this->assertSame(1, $res->json('totals.favorites'));
        $this->assertSame('Code', $res->json('notes_by_folder.0.name'));
        $this->assertSame('python', $res->json('most_used_tags.0.name'));
    }

    public function test_analytics_rejects_guest(): void
    {
        $this->getJson('/api/analytics')->assertUnauthorized();
    }
}
