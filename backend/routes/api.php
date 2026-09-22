<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\FolderController;
use App\Http\Controllers\Api\NlpController;
use App\Http\Controllers\Api\NoteController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\TagController;
use Illuminate\Support\Facades\Route;

// Public: registration + login (rate-limited against brute force)
Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

// Protected: bearer token from Sanctum required
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);

    // Notes: full CRUD + favorite/archive toggles (Phase 4).
    // Folders & tags wording comes in Phase 5.
    Route::get('/notes', [NoteController::class, 'index']);
    Route::post('/notes', [NoteController::class, 'store']);
    Route::get('/notes/{id}', [NoteController::class, 'show']);
    Route::put('/notes/{id}', [NoteController::class, 'update']);
    Route::delete('/notes/{id}', [NoteController::class, 'destroy']);
    Route::post('/notes/{id}/favorite', [NoteController::class, 'favorite']);
    Route::post('/notes/{id}/unfavorite', [NoteController::class, 'unfavorite']);
    Route::post('/notes/{id}/archive', [NoteController::class, 'archive']);
    Route::post('/notes/{id}/restore', [NoteController::class, 'restore']);

    // Folders & tags (Phase 5). Notes attach via folder_id / tag_ids.
    Route::get('/folders', [FolderController::class, 'index']);
    Route::post('/folders', [FolderController::class, 'store']);
    Route::get('/folders/{id}', [FolderController::class, 'show']);
    Route::put('/folders/{id}', [FolderController::class, 'update']);
    Route::delete('/folders/{id}', [FolderController::class, 'destroy']);

    Route::get('/tags', [TagController::class, 'index']);
    Route::post('/tags', [TagController::class, 'store']);
    Route::get('/tags/{id}', [TagController::class, 'show']);
    Route::put('/tags/{id}', [TagController::class, 'update']);
    Route::delete('/tags/{id}', [TagController::class, 'destroy']);

    // Search (Phase 7 keyword; Phase 10 adds ?mode=intelligent).
    // NOTE: /search/history must be registered BEFORE /search/{...}
    // style routes — currently no conflict, but keep history first.
    Route::get('/search/history', [SearchController::class, 'history']);
    Route::get('/search', [SearchController::class, 'index']);

    // NLP: related notes, duplicate check, keywords (Phases 11-13).
    // Static /notes/check-duplicate MUST come before /notes/{id} GET,
    // otherwise "check-duplicate" matches {id} and 404s.
    Route::post('/notes/check-duplicate', [NlpController::class, 'checkDuplicate']);
    Route::get('/notes/{id}/related', [NlpController::class, 'related']);
    Route::get('/notes/{id}/keywords', [NlpController::class, 'keywords']);

    // Analytics dashboard (Phase 14).
    Route::get('/analytics', [AnalyticsController::class, 'index']);

    // Optional admin (spec §User Roles): 403 unless is_admin.
    Route::get('/admin/stats', [AdminController::class, 'stats']);
    Route::get('/admin/users', [AdminController::class, 'users']);
    Route::delete('/admin/users/{id}', [AdminController::class, 'destroy']);
});
