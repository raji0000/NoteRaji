<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Phase 4 tests: note CRUD, ownership isolation, favorite/archive.
// Run in Docker: docker compose run --rm backend php artisan test
class NoteTest extends TestCase
{
    use RefreshDatabase;

    private function authHeaders(User $user): array
    {
        // Forget cached guards so each call authenticates from its own
        // token (see FolderTagTest helper for why this matters).
        $this->app['auth']->forgetGuards();

        return ['Authorization' => "Bearer {$user->createToken('test')->plainTextToken}"];
    }

    public function test_user_can_create_and_view_note(): void
    {
        $user = User::factory()->create();

        $id = $this->postJson('/api/notes', [
            'title' => 'Python Functions',
            'content' => 'def foo(): pass',
        ], $this->authHeaders($user))->assertCreated()->json('note.id');

        $this->getJson("/api/notes/$id", $this->authHeaders($user))
            ->assertOk()->assertJsonPath('note.title', 'Python Functions');

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $user->id, 'action' => 'note_created', 'note_id' => $id,
        ]);
    }

    // Regression: saving a note with NO tags selected sent tag_ids: []
    // and 500'd with 'Undefined array key "tag_ids"'. The trait returned
    // 'sometimes'/'array' under numeric keys, so tag_ids had no rule of
    // its own and validated() omitted it entirely for an empty array.
    public function test_create_and_update_note_with_empty_tag_ids(): void
    {
        $user = User::factory()->create();

        $id = $this->postJson('/api/notes', [
            'title' => 'cybersecurity',
            'content' => 'hi this all for the cyber',
            'tag_ids' => [],
        ], $this->authHeaders($user))->assertCreated()->json('note.id');

        $this->assertDatabaseCount('note_tag', 0);

        $this->putJson("/api/notes/$id", [
            'title' => 'cybersecurity edited',
            'tag_ids' => [],
        ], $this->authHeaders($user))->assertOk();

        $this->assertDatabaseCount('note_tag', 0);
    }

    // tag_ids now has a real rule, so a non-array is rejected (422)
    // rather than silently slipping past validation.
    public function test_tag_ids_must_be_an_array(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/notes', [
            'title' => 'x',
            'content' => 'y',
            'tag_ids' => 'not-an-array',
        ], $this->authHeaders($user))->assertStatus(422)->assertJsonValidationErrors('tag_ids');
    }

    public function test_create_requires_title_and_content(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/notes', ['title' => '', 'content' => 'x'], $this->authHeaders($user))
            ->assertUnprocessable()->assertJsonValidationErrors('title');
    }

    public function test_user_cannot_see_update_or_delete_other_users_note(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $note = Note::create([
            'user_id' => $a->id, 'title' => 'A secret', 'content' => 'hidden',
        ]);

        // 404 (not 403) so B cannot confirm A's note IDs exist.
        $this->getJson("/api/notes/{$note->id}", $this->authHeaders($b))->assertNotFound();
        $this->putJson("/api/notes/{$note->id}", ['title' => 'Hacked'], $this->authHeaders($b))->assertNotFound();
        $this->deleteJson("/api/notes/{$note->id}", [], $this->authHeaders($b))->assertNotFound();

        // B's list is empty; note is untouched.
        $this->getJson('/api/notes', $this->authHeaders($b))
            ->assertOk()->assertJsonPath('total', 0);
        $this->assertSame('A secret', $note->fresh()->title);
    }

    public function test_favorite_and_unfavorite(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        $id = Note::create(['user_id' => $user->id, 'title' => 'T', 'content' => 'C'])->id;

        $this->postJson("/api/notes/$id/favorite", [], $h)
            ->assertOk()->assertJsonPath('note.is_favorite', true);
        $this->getJson('/api/notes?favorite=1', $h)->assertOk()->assertJsonPath('total', 1);

        $this->postJson("/api/notes/$id/unfavorite", [], $h)
            ->assertOk()->assertJsonPath('note.is_favorite', false);
        $this->getJson('/api/notes?favorite=1', $h)->assertOk()->assertJsonPath('total', 0);
    }

    public function test_archived_notes_hidden_from_default_list(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        $id = Note::create(['user_id' => $user->id, 'title' => 'T', 'content' => 'C'])->id;

        $this->postJson("/api/notes/$id/archive", [], $h)
            ->assertOk()->assertJsonPath('note.is_archived', true);

        // Regression: default '0' is falsy — must still filter.
        $this->getJson('/api/notes', $h)->assertOk()->assertJsonPath('total', 0);
        $this->getJson('/api/notes?archived=1', $h)->assertOk()->assertJsonPath('total', 1);
        $this->getJson('/api/notes?archived=all', $h)->assertOk()->assertJsonPath('total', 1);

        $this->postJson("/api/notes/$id/restore", [], $h)
            ->assertOk()->assertJsonPath('note.is_archived', false);
        $this->getJson('/api/notes', $h)->assertOk()->assertJsonPath('total', 1);
    }

    public function test_user_can_update_and_delete_own_note(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        $id = Note::create(['user_id' => $user->id, 'title' => 'Old', 'content' => 'C'])->id;

        $this->putJson("/api/notes/$id", ['title' => 'New'], $h)
            ->assertOk()->assertJsonPath('note.title', 'New');

        $this->deleteJson("/api/notes/$id", [], $h)->assertOk();
        $this->getJson("/api/notes/$id", $h)->assertNotFound();
    }

    public function test_unauthenticated_requests_rejected(): void
    {
        $this->getJson('/api/notes')->assertUnauthorized();
        $this->postJson('/api/notes', ['title' => 'T', 'content' => 'C'])->assertUnauthorized();
    }
}
