<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SearchHistory extends Model
{
    use HasFactory;

    protected $table = 'search_history';

    const UPDATED_AT = null;

    protected $fillable = ['user_id', 'query'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
