<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Phases 11/12/13 tests: related notes, duplicate detection, keywords.
// Require the NLP container (docker compose up nlp-service).
// NlpService fails open, so tests assert structure, not exact scores.
class NlpTest extends TestCase
{
    use RefreshDatabase;

    private function authHeaders(User $user): array
    {
        $this->app['auth']->forgetGuards();

        return ['Authorization' => "Bearer {$user->createToken('test')->plainTextToken}"];
    }

    public function test_related_notes_scoped_to_owner(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $target = Note::create(['user_id' => $a->id, 'title' => 'Python Functions', 'content' => 'def foo(): pass closures decorators']);
        Note::create(['user_id' => $a->id, 'title' => 'Python Decorators', 'content' => 'decorators wrap functions closures']);
        Note::create(['user_id' => $b->id, 'title' => 'Python Functions Copy', 'content' => 'def foo(): pass closures decorators']);

        $res = $this->getJson("/api/notes/{$target->id}/related", $this->authHeaders($a))->assertOk();

        // B's note must never leak into A's recommendations.
        foreach ($res->json('data') as $row) {
            $this->assertNotSame('Python Functions Copy', $row['title']);
        }
        // Other user's note id is invisible (404, not 403).
        $this->getJson("/api/notes/{$target->id}/related", $this->authHeaders($b))->assertNotFound();
    }

    public function test_duplicate_check_warns_but_does_not_block(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        $orig = Note::create(['user_id' => $user->id, 'title' => 'Intro to Python Functions', 'content' => 'def foo(): pass functions tutorial basics']);

        $res = $this->postJson('/api/notes/check-duplicate', [
            'title' => 'Intro to Python Functions',
            'content' => 'def foo(): pass functions tutorial basics',
        ], $h)->assertOk();

        $this->assertTrue($res->json('is_duplicate'));
        $this->assertSame($orig->id, $res->json('matches.0.id'));

        // Excluding self (edit flow) yields no matches.
        $this->postJson('/api/notes/check-duplicate', [
            'title' => 'Intro to Python Functions',
            'content' => 'def foo(): pass functions tutorial basics',
            'exclude_id' => $orig->id,
        ], $h)->assertOk()->assertJsonPath('is_duplicate', false);
    }

    public function test_duplicate_check_validates_input(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/notes/check-duplicate', ['title' => 'x'], $this->authHeaders($user))
            ->assertUnprocessable();
    }

    public function test_keywords_return_terms_for_note(): void
    {
        $user = User::factory()->create();
        $note = Note::create([
            'user_id' => $user->id,
            'title' => 'Introduction to Database Management Systems',
            'content' => 'database DBMS management information systems data storage',
        ]);

        $res = $this->getJson("/api/notes/{$note->id}/keywords", $this->authHeaders($user))->assertOk();
        $terms = collect($res->json('keywords'))->pluck('term')->all();

        $this->assertContains('database', $terms);
    }

    public function test_intelligent_search_mode_returns_ranked_results(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        Note::create(['user_id' => $user->id, 'title' => 'Python Functions', 'content' => 'def foo(): pass closures']);
        Note::create(['user_id' => $user->id, 'title' => 'Grocery list', 'content' => 'milk eggs']);

        $res = $this->getJson('/api/search?q=python+functions&mode=intelligent', $h)->assertOk();

        $this->assertSame('intelligent', $res->json('mode'));
        $this->assertSame('Python Functions', $res->json('data.0.title'));
        $this->assertArrayHasKey('similarity', $res->json('data.0'));
    }
}
