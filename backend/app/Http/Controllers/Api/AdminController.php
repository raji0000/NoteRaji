<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Note;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// Optional Admin role (spec §User Roles): system-wide stats + user management.
// Gate is inline: abort 403 unless the caller has is_admin=true.
// (is_admin is NOT mass-assignable — promote via tinker or seeder.)
class AdminController extends Controller
{
    private function ensureAdmin(Request $request): void
    {
        abort_unless($request->user()->is_admin, 403, 'Admin access required.');
    }

    // GET /api/admin/stats
    public function stats(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);

        return response()->json([
            'users' => User::count(),
            'notes' => Note::count(),
            'notes_archived' => Note::where('is_archived', true)->count(),
            'notes_favorited' => Note::where('is_favorite', true)->count(),
            'searches' => \App\Models\SearchHistory::count(),
            'activity_logs' => ActivityLog::count(),
            'notes_per_user' => User::withCount('notes')
                ->orderByDesc('notes_count')->limit(10)
                ->get(['id', 'name', 'email']),
        ]);
    }

    // GET /api/admin/users
    public function users(Request $request): JsonResponse
    {
        $this->ensureAdmin($request);

        $users = User::withCount('notes')->latest('id')->paginate(20);

        return response()->json($users);
    }

    // DELETE /api/admin/users/{id} — removes user + their notes (cascade via FK).
    public function destroy(Request $request, int $id): JsonResponse
    {
        $this->ensureAdmin($request);

        $target = User::findOrFail($id);
        abort_if($target->id === $request->user()->id, 422, 'You cannot delete your own admin account.');

        $target->delete();

        return response()->json(['message' => 'User deleted.']);
    }
}
