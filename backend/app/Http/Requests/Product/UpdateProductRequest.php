<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->hasRole('admin');
    }

    public function rules(): array
    {
        $productId = (int) $this->route('id');

        return [
            'sku' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('products', 'sku')->ignore($productId)],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'brand' => ['sometimes', 'required', 'string', 'max:100'],
            'category' => ['sometimes', 'required', Rule::in(['machine', 'spare_part'])],
            'specifications' => ['nullable', 'array'],
            'list_price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'floor_price' => ['sometimes', 'required', 'numeric', 'min:0', 'lte:list_price'],
            'warranty_months' => ['sometimes', 'required', 'integer', 'min:0', 'max:120'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'floor_price.lte' => 'Giá sàn tối thiểu không được lớn hơn giá niêm yết.',
            'sku.unique' => 'Mã SKU sản phẩm đã tồn tại.',
        ];
    }
}
