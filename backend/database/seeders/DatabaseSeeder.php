<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\Folder;
use App\Models\Note;
use App\Models\NoteSimilarity;
use App\Models\SearchHistory;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $admin = User::factory()->create([
            'name' => 'NoteRaji Admin',
            'email' => 'admin@noteraji.test',
            'password' => Hash::make('password123'),
            'is_admin' => true,
        ]);

        $alice = User::factory()->create([
            'name' => 'Alice Sharma',
            'email' => 'alice@noteraji.test',
            'password' => Hash::make('password123'),
        ]);

        $bob = User::factory()->create([
            'name' => 'Bob Karki',
            'email' => 'bob@noteraji.test',
            'password' => Hash::make('password123'),
        ]);

        $study = Folder::create([
            'user_id' => $alice->id,
            'name' => 'Study',
            'description' => 'Course notes and revision material.',
        ]);

        $projects = Folder::create([
            'user_id' => $alice->id,
            'name' => 'Projects',
            'description' => 'Implementation notes and planning.',
        ]);

        $python = Tag::create(['user_id' => $alice->id, 'name' => 'python']);
        $database = Tag::create(['user_id' => $alice->id, 'name' => 'database']);
        $laravel = Tag::create(['user_id' => $alice->id, 'name' => 'laravel']);

        $note1 = Note::create([
            'user_id' => $alice->id,
            'folder_id' => $study->id,
            'title' => 'Python Functions',
            'content' => 'Functions help organize reusable logic. Defining parameters and return values keeps code clean.',
            'is_favorite' => true,
        ]);
        $note1->tags()->sync([$python->id]);

        $note2 = Note::create([
            'user_id' => $alice->id,
            'folder_id' => $study->id,
            'title' => 'Python Decorators',
            'content' => 'Decorators wrap functions to add behavior such as logging, validation, and caching.',
        ]);
        $note2->tags()->sync([$python->id]);

        $note3 = Note::create([
            'user_id' => $alice->id,
            'folder_id' => $projects->id,
            'title' => 'Laravel Authentication Flow',
            'content' => 'Sanctum tokens, login validation, and protected routes keep API sessions secure.',
        ]);
        $note3->tags()->sync([$laravel->id]);

        $note4 = Note::create([
            'user_id' => $alice->id,
            'folder_id' => $projects->id,
            'title' => 'Database Normalization',
            'content' => 'Normal forms reduce duplication and improve update consistency for relational data.',
            'is_archived' => true,
        ]);
        $note4->tags()->sync([$database->id]);

        NoteSimilarity::insert([
            [
                'note_id' => $note1->id,
                'related_note_id' => $note2->id,
                'similarity_score' => 0.8734,
                'created_at' => now(),
            ],
            [
                'note_id' => $note2->id,
                'related_note_id' => $note1->id,
                'similarity_score' => 0.8734,
                'created_at' => now(),
            ],
            [
                'note_id' => $note3->id,
                'related_note_id' => $note4->id,
                'similarity_score' => 0.4125,
                'created_at' => now(),
            ],
        ]);

        SearchHistory::insert([
            ['user_id' => $alice->id, 'query' => 'python functions', 'created_at' => now()->subDay()],
            ['user_id' => $alice->id, 'query' => 'laravel auth', 'created_at' => now()->subHours(6)],
            ['user_id' => $alice->id, 'query' => 'database normalization', 'created_at' => now()->subHour()],
            ['user_id' => $bob->id, 'query' => 'exam notes', 'created_at' => now()->subHours(2)],
        ]);

        ActivityLog::insert([
            ['user_id' => $alice->id, 'action' => 'register', 'note_id' => null, 'created_at' => now()->subDay()],
            ['user_id' => $alice->id, 'action' => 'note_created', 'note_id' => $note1->id, 'created_at' => now()->subHours(12)],
            ['user_id' => $alice->id, 'action' => 'note_created', 'note_id' => $note2->id, 'created_at' => now()->subHours(11)],
            ['user_id' => $alice->id, 'action' => 'search', 'note_id' => null, 'created_at' => now()->subHours(6)],
            ['user_id' => $admin->id, 'action' => 'login', 'note_id' => null, 'created_at' => now()->subHours(3)],
        ]);
    }
}
