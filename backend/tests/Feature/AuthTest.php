<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// Phase 3 tests: authentication + user isolation.
// Run in Docker: docker compose run --rm backend php artisan test
// (phpunit.xml points at the notesphere_testing database).
class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_get_token(): void
    {
        $res = $this->postJson('/api/auth/register', [
            'name' => 'Raji',
            'email' => 'raji@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $res->assertCreated()
            ->assertJsonStructure(['user' => ['id', 'name', 'email'], 'token']);

        $this->assertDatabaseHas('users', ['email' => 'raji@example.com']);
        $this->assertDatabaseHas('activity_logs', ['action' => 'register']);
    }

    public function test_register_rejects_duplicate_email(): void
    {
        User::factory()->create(['email' => 'dup@example.com']);

        $this->postJson('/api/auth/register', [
            'name' => 'X',
            'email' => 'dup@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_user_can_login_logout_and_token_is_revoked(): void
    {
        User::factory()->create(['email' => 'u@example.com', 'password' => 'password123']);

        $token = $this->postJson('/api/auth/login', [
            'email' => 'u@example.com',
            'password' => 'password123',
        ])->assertOk()->json('token');

        $this->getJson('/api/profile', ['Authorization' => "Bearer $token"])
            ->assertOk()->assertJsonPath('user.email', 'u@example.com');

        $this->postJson('/api/auth/logout', [], ['Authorization' => "Bearer $token"])
            ->assertOk();

        // Forget cached guards: within one test the app instance (and its
        // resolved sanctum guard + user) persists across HTTP calls, unlike
        // real requests. Without this, the old user would leak into the
        // next call and it would wrongly return 200.
        $this->app['auth']->forgetGuards();

        // Old token must no longer work.
        $this->getJson('/api/profile', ['Authorization' => "Bearer $token"])
            ->assertUnauthorized();
    }

    public function test_login_rejects_wrong_password(): void
    {
        User::factory()->create(['email' => 'u2@example.com', 'password' => 'password123']);

        $this->postJson('/api/auth/login', [
            'email' => 'u2@example.com',
            'password' => 'wrongpassword',
        ])->assertUnprocessable();
    }

    public function test_profile_requires_authentication(): void
    {
        $this->getJson('/api/profile')->assertUnauthorized();
    }
}
