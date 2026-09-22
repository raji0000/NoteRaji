<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Phase 2: cache table for TF-IDF/Cosine results (Related Notes module).
// One row = "note_id is X% similar to related_note_id".
// Spec asks for created_at only (no updated_at), so we use
// a single timestamp instead of $table->timestamps().
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('note_similarity', function (Blueprint $table) {
            $table->id();
            $table->foreignId('note_id')->constrained()->cascadeOnDelete();
            // related_note_id also points at notes table
            $table->foreignId('related_note_id')->constrained('notes')->cascadeOnDelete();
            // 0.0000 – 1.0000 cosine similarity score
            $table->decimal('similarity_score', 5, 4);
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['note_id', 'related_note_id']);
            $table->index('note_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('note_similarity');
    }
};
