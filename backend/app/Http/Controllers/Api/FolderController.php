<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreFolderRequest;
use App\Http\Requests\UpdateFolderRequest;
use App\Models\ActivityLog;
use App\Models\Folder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FolderController extends Controller
{
    // GET /api/folders — with note counts for the Analytics/sidebar UI.
    public function index(Request $request): JsonResponse
    {
        $folders = Folder::ownedBy($request->user()->id)
            ->withCount('notes')
            ->orderBy('name')
            ->paginate(15);

        return response()->json($folders);
    }

    // POST /api/folders
    public function store(StoreFolderRequest $request): JsonResponse
    {
        $folder = Folder::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'folder_created',
        ]);

        return response()->json(['folder' => $folder->loadCount('notes')], 201);
    }

    // GET /api/folders/{id}
    public function show(Request $request, int $id): JsonResponse
    {
        $folder = Folder::ownedBy($request->user()->id)->withCount('notes')->findOrFail($id);

        return response()->json(['folder' => $folder]);
    }

    // PUT /api/folders/{id}
    public function update(UpdateFolderRequest $request, int $id): JsonResponse
    {
        $folder = Folder::ownedBy($request->user()->id)->findOrFail($id);
        $folder->update($request->validated());

        return response()->json(['folder' => $folder->fresh()->loadCount('notes')]);
    }

    // DELETE /api/folders/{id}
    // Notes are KEPT: folder_id becomes NULL via nullOnDelete.
    public function destroy(Request $request, int $id): JsonResponse
    {
        $folder = Folder::ownedBy($request->user()->id)->findOrFail($id);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'folder_deleted',
        ]);

        $folder->delete();

        return response()->json(['message' => 'Folder deleted. Notes were kept.']);
    }
}
