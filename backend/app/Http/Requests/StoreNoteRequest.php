<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreNoteRequest extends FormRequest
{
    use ValidatesNoteOwnership;

    public function authorize(): bool
    {
        return true; // ownership enforced by query scoping in controller
    }

    public function rules(): array
    {
        return array_merge([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'folder_id' => $this->folderRules(),
            'is_favorite' => ['sometimes', 'boolean'],
        ], $this->tagsRules());
    }
}
