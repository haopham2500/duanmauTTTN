<?php

namespace App\Http\Requests\SalesTarget;

use Illuminate\Foundation\Http\FormRequest;

class UpsertSalesTargetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->hasAnyRole(['admin', 'manager']);
    }

    public function rules(): array
    {
        return [
            'year' => ['required', 'integer', 'min:2020', 'max:2100'],
            'month' => ['required', 'integer', 'min:1', 'max:12'],
            'targets' => ['required', 'array', 'min:1'],
            'targets.*.user_id' => ['required', 'integer', 'exists:users,id'],
            'targets.*.target_amount' => ['required', 'numeric', 'min:0'],
        ];
    }
}
