<?php

namespace App\Http\Requests\Opportunity;

use Illuminate\Foundation\Http\FormRequest;

class UpdateOpportunityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'stage' => ['required', 'in:lead,survey,quoted,negotiation,won,lost'],
            'expected_value' => ['required', 'numeric', 'min:0'],
            'expected_close_date' => ['nullable', 'date'],
            'lost_reason' => ['nullable', 'required_if:stage,lost', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Vui lòng nhập tiêu đề cơ hội bán hàng.',
            'customer_id.required' => 'Vui lòng chọn khách hàng.',
            'expected_value.required' => 'Vui lòng nhập giá trị dự kiến.',
            'lost_reason.required_if' => 'Bắt buộc nhập lý do thất bại khi chuyển sang Trượt đơn (Lost).',
        ];
    }
}
