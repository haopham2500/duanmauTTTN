<?php

namespace App\Http\Requests\Quotation;

use Illuminate\Foundation\Http\FormRequest;

class StoreQuotationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'opportunity_id' => ['required', 'integer', 'exists:opportunities,id'],
            'discount_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'vat_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'valid_until' => ['required', 'date'],
            'terms_and_conditions' => ['nullable', 'string'],
            'submit' => ['sometimes', 'boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.note' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'opportunity_id.required' => 'Vui lòng chọn cơ hội bán hàng.',
            'valid_until.required' => 'Vui lòng chọn ngày hiệu lực báo giá.',
            'items.required' => 'Báo giá phải có ít nhất 1 dòng sản phẩm.',
            'items.min' => 'Báo giá phải có ít nhất 1 dòng sản phẩm.',
            'items.*.product_id.required' => 'Vui lòng chọn sản phẩm.',
            'items.*.quantity.min' => 'Số lượng phải lớn hơn hoặc bằng 1.',
            'items.*.unit_price.min' => 'Đơn giá không được âm.',
        ];
    }
}
