<?php

namespace Tests\Feature;

use App\Models\Folder;
use App\Models\Note;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Phase 5 tests: folder/tag CRUD, per-user uniqueness,
// cross-user isolation, safe delete, note attachment.
// Run in Docker: docker compose run --rm backend php artisan test
class FolderTagTest extends TestCase
{
    use RefreshDatabase;

    private function authHeaders(User $user): array
    {
        // Same lesson as AuthTest: the app (and its resolved guard user)
        // persists across calls within one test, unlike real requests.
        // Forget guards so each call authenticates from its own token —
        // otherwise the first user "leaks" into later calls and
        // cross-user tests falsely pass/fail.
        $this->app['auth']->forgetGuards();

        return ['Authorization' => 'Bearer '.$user->createToken('test')->plainTextToken];
    }

    public function test_folder_crud_with_notes_count(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);

        $id = $this->postJson('/api/folders', ['name' => 'Study'], $h)
            ->assertCreated()->json('folder.id');

        $this->putJson("/api/folders/$id", ['description' => 'Course notes'], $h)
            ->assertOk()->assertJsonPath('folder.description', 'Course notes');

        Note::create(['user_id' => $user->id, 'folder_id' => $id, 'title' => 'T', 'content' => 'C']);

        $this->getJson("/api/folders/$id", $h)
            ->assertOk()->assertJsonPath('folder.notes_count', 1);
    }

    public function test_folder_name_unique_per_user_but_reusable_across_users(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();

        $this->postJson('/api/folders', ['name' => 'Study'], $this->authHeaders($a))->assertCreated();
        // Same user, same name → 422.
        $this->postJson('/api/folders', ['name' => 'Study'], $this->authHeaders($a))
            ->assertUnprocessable()->assertJsonValidationErrors('name');
        // Different user, same name → 201.
        $this->postJson('/api/folders', ['name' => 'Study'], $this->authHeaders($b))->assertCreated();
    }

    public function test_user_cannot_access_other_users_folder(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $folder = Folder::create(['user_id' => $a->id, 'name' => 'Private']);

        $this->getJson("/api/folders/{$folder->id}", $this->authHeaders($b))->assertNotFound();
        $this->deleteJson("/api/folders/{$folder->id}", [], $this->authHeaders($b))->assertNotFound();
    }

    public function test_deleting_folder_keeps_notes_with_null_folder(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        $folder = Folder::create(['user_id' => $user->id, 'name' => 'Temp']);
        $note = Note::create([
            'user_id' => $user->id, 'folder_id' => $folder->id, 'title' => 'T', 'content' => 'C',
        ]);

        $this->deleteJson("/api/folders/{$folder->id}", [], $h)->assertOk();

        $this->assertNull($note->fresh()->folder_id);
        $this->assertDatabaseHas('notes', ['id' => $note->id]);
    }

    public function test_tag_crud_and_uniqueness(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);

        $id = $this->postJson('/api/tags', ['name' => 'python'], $h)
            ->assertCreated()->json('tag.id');

        $this->postJson('/api/tags', ['name' => 'python'], $h)
            ->assertUnprocessable()->assertJsonValidationErrors('name');

        $this->putJson("/api/tags/$id", ['name' => 'php'], $h)
            ->assertOk()->assertJsonPath('tag.name', 'php');

        $other = User::factory()->create();
        $this->getJson("/api/tags/$id", $this->authHeaders($other))->assertNotFound();
    }

    public function test_note_attach_folder_and_tags_with_ownership_checks(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $folder = Folder::create(['user_id' => $a->id, 'name' => 'F']);
        $tag = Tag::create(['user_id' => $a->id, 'name' => 't']);

        // Owner can attach both.
        $this->postJson('/api/notes', [
            'title' => 'T', 'content' => 'C',
            'folder_id' => $folder->id, 'tag_ids' => [$tag->id],
        ], $this->authHeaders($a))->assertCreated()->assertJsonPath('note.folder.id', $folder->id);

        // Stranger can attach neither.
        $this->postJson('/api/notes', [
            'title' => 'T', 'content' => 'C', 'folder_id' => $folder->id,
        ], $this->authHeaders($b))->assertUnprocessable()->assertJsonValidationErrors('folder_id');
        $this->postJson('/api/notes', [
            'title' => 'T', 'content' => 'C', 'tag_ids' => [$tag->id],
        ], $this->authHeaders($b))->assertUnprocessable()->assertJsonValidationErrors('tag_ids.0');

        // Filters find the note.
        $this->getJson("/api/notes?folder_id={$folder->id}", $this->authHeaders($a))
            ->assertOk()->assertJsonPath('total', 1);
        $this->getJson("/api/notes?tag_id={$tag->id}", $this->authHeaders($a))
            ->assertOk()->assertJsonPath('total', 1);
    }

    public function test_deleting_tag_keeps_notes(): void
    {
        $user = User::factory()->create();
        $h = $this->authHeaders($user);
        $tag = Tag::create(['user_id' => $user->id, 'name' => 't']);
        $note = Note::create(['user_id' => $user->id, 'title' => 'T', 'content' => 'C']);
        $note->tags()->sync([$tag->id]);

        $this->deleteJson("/api/tags/{$tag->id}", [], $h)->assertOk();

        $this->assertDatabaseHas('notes', ['id' => $note->id]);
        $this->assertCount(0, $note->fresh()->tags);
    }
}
