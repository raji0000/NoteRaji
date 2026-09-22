<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateFolderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // "ignore" the folder being updated so keeping the same name passes.
        $folderId = (int) $this->route('id');

        return [
            'name' => [
                'sometimes', 'string', 'max:255',
                Rule::unique('folders', 'name')
                    ->where('user_id', $this->user()->id)
                    ->ignore($folderId),
            ],
            'description' => ['nullable', 'string'],
        ];
    }
}
