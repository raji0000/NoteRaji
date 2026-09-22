<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTagRequest;
use App\Http\Requests\UpdateTagRequest;
use App\Models\ActivityLog;
use App\Models\Tag;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TagController extends Controller
{
    // GET /api/tags — with note counts for the Analytics/sidebar UI.
    public function index(Request $request): JsonResponse
    {
        $tags = Tag::ownedBy($request->user()->id)
            ->withCount('notes')
            ->orderBy('name')
            ->paginate(15);

        return response()->json($tags);
    }

    // POST /api/tags
    public function store(StoreTagRequest $request): JsonResponse
    {
        $tag = Tag::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
        ]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'tag_created',
        ]);

        return response()->json(['tag' => $tag->loadCount('notes')], 201);
    }

    // GET /api/tags/{id}
    public function show(Request $request, int $id): JsonResponse
    {
        $tag = Tag::ownedBy($request->user()->id)->withCount('notes')->findOrFail($id);

        return response()->json(['tag' => $tag]);
    }

    // PUT /api/tags/{id}
    public function update(UpdateTagRequest $request, int $id): JsonResponse
    {
        $tag = Tag::ownedBy($request->user()->id)->findOrFail($id);
        $tag->update($request->validated());

        return response()->json(['tag' => $tag->fresh()->loadCount('notes')]);
    }

    // DELETE /api/tags/{id}
    // Pivot rows are removed (cascade); notes themselves are kept.
    public function destroy(Request $request, int $id): JsonResponse
    {
        $tag = Tag::ownedBy($request->user()->id)->findOrFail($id);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'tag_deleted',
        ]);

        $tag->delete();

        return response()->json(['message' => 'Tag deleted. Notes were kept.']);
    }
}
