<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// Shared rules so create & update validate ownership the same way:
// folder_id and tag_ids must belong to the authenticated user,
// otherwise User A could attach User B's folder/tag to their note.
trait ValidatesNoteOwnership
{
    protected function folderRules(): array
    {
        return [
            'nullable', 'integer',
            Rule::exists('folders', 'id')->where('user_id', $this->user()->id),
        ];
    }

    protected function tagsRules(): array
    {
        return [
            // NOTE: this MUST be keyed 'tag_ids'. Returning bare
            // 'sometimes', 'array' entries gives them numeric keys, so
            // tag_ids ends up with no rule of its own: validated() then
            // omits it for an empty array and the controller blows up.
            'tag_ids' => ['sometimes', 'array'],
            'tag_ids.*' => [
                'integer',
                Rule::exists('tags', 'id')->where('user_id', $this->user()->id),
            ],
        ];
    }
}
