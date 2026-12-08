<?php

namespace App\Http\Requests\Opportunity;

use Illuminate\Foundation\Http\FormRequest;

class UpdateOpportunityStageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'stage' => ['required', 'in:lead,survey,quoted,negotiation,won,lost'],
            'lost_reason' => ['nullable', 'required_if:stage,lost', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'stage.required' => 'Vui lòng chọn giai đoạn mới.',
            'stage.in' => 'Giai đoạn không hợp lệ.',
            'lost_reason.required_if' => 'Bắt buộc nhập lý do thất bại khi chuyển cơ hội sang trạng thái Trượt đơn (Lost).',
        ];
    }
}
