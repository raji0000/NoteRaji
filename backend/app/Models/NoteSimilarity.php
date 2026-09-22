<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NoteSimilarity extends Model
{
    use HasFactory;

    protected $table = 'note_similarity';

    // Table has created_at only (no updated_at) per spec.
    const UPDATED_AT = null;

    protected $fillable = ['note_id', 'related_note_id', 'similarity_score'];

    protected function casts(): array
    {
        return ['similarity_score' => 'float'];
    }

    public function note(): BelongsTo
    {
        return $this->belongsTo(Note::class, 'note_id');
    }

    public function relatedNote(): BelongsTo
    {
        return $this->belongsTo(Note::class, 'related_note_id');
    }
}
