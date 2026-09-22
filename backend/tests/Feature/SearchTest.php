<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Phase 7 tests: keyword search scoping, validation, history logging.
// Run: php artisan test --filter=SearchTest
class SearchTest extends TestCase
{
    use RefreshDatabase;

    private function authHeaders(User $user): array
    {
        $this->app['auth']->forgetGuards();

        return ['Authorization' => "Bearer {$user->createToken('test')->plainTextToken}"];
    }

    public function test_keyword_search_matches_title_and_content(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        Note::create(['user_id' => $user->id, 'title' => 'Python Functions', 'content' => 'def foo(): pass']);
        Note::create(['user_id' => $user->id, 'title' => 'Grocery list', 'content' => 'milk and eggs']);

        $res = $this->getJson('/api/search?q=python', $h)->assertOk();

        $this->assertSame('keyword', $res->json('mode'));
        $this->assertSame(1, $res->json('total'));
        $this->assertSame('Python Functions', $res->json('data.0.title'));
        $this->assertDatabaseHas('search_history', ['user_id' => $user->id, 'query' => 'python']);
    }

    public function test_search_is_case_insensitive_and_scoped_to_owner(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        Note::create(['user_id' => $a->id, 'title' => 'Secret Python', 'content' => 'hidden']);

        // B searches the same term — sees nothing, learns nothing about A.
        $this->getJson('/api/search?q=PYTHON', $this->authHeaders($b))
            ->assertOk()->assertJsonPath('total', 0);

        // A finds it with different casing.
        $this->getJson('/api/search?q=PYTHON', $this->authHeaders($a))
            ->assertOk()->assertJsonPath('total', 1);
    }

    public function test_search_hides_archived_by_default(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        Note::create(['user_id' => $user->id, 'title' => 'Old python', 'content' => 'x', 'is_archived' => true]);

        $this->getJson('/api/search?q=python', $h)->assertOk()->assertJsonPath('total', 0);
        $this->getJson('/api/search?q=python&archived=1', $h)->assertOk()->assertJsonPath('total', 1);
        $this->getJson('/api/search?q=python&archived=all', $h)->assertOk()->assertJsonPath('total', 1);
    }

    public function test_search_requires_query(): void
    {
        $user = User::factory()->create();

        $this->getJson('/api/search', $this->authHeaders($user))->assertUnprocessable();
        $this->getJson('/api/search?q=', $this->authHeaders($user))->assertUnprocessable();
    }

    public function test_unauthenticated_search_rejected(): void
    {
        // NOTE: kept in its own test — calling an authenticated route
        // first in the same test caches the guard user and a later
        // "guest" call would incorrectly pass (see authHeaders helper).
        $this->getJson('/api/search?q=python')->assertUnauthorized();
        $this->getJson('/api/search/history')->assertUnauthorized();
    }

    public function test_search_history_returns_recent_queries(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        $this->getJson('/api/search?q=python', $h)->assertOk();
        $this->getJson('/api/search?q=django', $h)->assertOk();

        $res = $this->getJson('/api/search/history', $h)->assertOk();
        $queries = collect($res->json('data'))->pluck('query')->all();

        $this->assertSame(['django', 'python'], $queries);
    }
}
