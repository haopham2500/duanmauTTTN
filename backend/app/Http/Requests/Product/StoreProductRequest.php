<?php

namespace App\Http\Requests\Product;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProductRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->hasRole('admin');
    }

    public function rules(): array
    {
        return [
            'sku' => ['required', 'string', 'max:100', 'unique:products,sku'],
            'name' => ['required', 'string', 'max:255'],
            'brand' => ['required', 'string', 'max:100'],
            'category' => ['required', Rule::in(['machine', 'spare_part'])],
            'specifications' => ['nullable', 'array'],
            'list_price' => ['required', 'numeric', 'min:0'],
            'floor_price' => ['required', 'numeric', 'min:0', 'lte:list_price'],
            'warranty_months' => ['required', 'integer', 'min:0', 'max:120'],
            'is_active' => ['boolean'],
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
