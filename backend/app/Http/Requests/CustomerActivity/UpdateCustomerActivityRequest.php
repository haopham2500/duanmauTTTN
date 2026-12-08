<?php

namespace App\Http\Requests\CustomerActivity;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCustomerActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'activity_type' => ['required', 'in:call,zalo,meeting,email,site_survey'],
            'notes' => ['required', 'string'],
            'next_follow_up_at' => ['nullable', 'date'],
            'is_completed' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'activity_type.required' => 'Vui lòng chọn hình thức tương tác.',
            'activity_type.in' => 'Hình thức tương tác không hợp lệ.',
            'notes.required' => 'Vui lòng nhập nội dung tương tác.',
            'next_follow_up_at.date' => 'Thời gian nhắc lịch không hợp lệ.',
        ];
    }
}
