<?php

namespace App\Http\Requests\Opportunity;

use Illuminate\Foundation\Http\FormRequest;

class StoreOpportunityRequest extends FormRequest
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
            'stage' => ['sometimes', 'in:lead,survey,quoted,negotiation,won,lost'],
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
            'customer_id.exists' => 'Khách hàng không tồn tại.',
            'expected_value.required' => 'Vui lòng nhập giá trị dự kiến.',
            'expected_value.min' => 'Giá trị dự kiến phải lớn hơn hoặc bằng 0.',
            'lost_reason.required_if' => 'Vui lòng nhập lý do thất bại khi chuyển trạng thái sang Trượt đơn (Lost).',
        ];
    }
}
