<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFolderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Unique PER user: A and B can both have "Study", but A cannot twice.
            'name' => [
                'required', 'string', 'max:255',
                Rule::unique('folders', 'name')->where('user_id', $this->user()->id),
            ],
            'description' => ['nullable', 'string'],
        ];
    }
}
