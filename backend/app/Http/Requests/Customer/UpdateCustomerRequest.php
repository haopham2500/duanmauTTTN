<?php

namespace App\Http\Requests\Customer;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCustomerRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'company_name' => ['required', 'string', 'max:255'],
            'tax_code' => ['nullable', 'string', 'max:50'],
            'address' => ['nullable', 'string', 'max:255'],
            'factory_scale' => ['nullable', 'string', 'max:100'],
            'contact_person' => ['required', 'string', 'max:255'],
            'contact_phone' => ['required', 'string', 'max:20'],
            'contact_email' => ['nullable', 'email', 'max:255'],
            'type' => ['required', 'in:new,potential,loyal'],
        ];
    }

    public function messages(): array
    {
        return [
            'company_name.required' => 'Vui lòng nhập tên công ty / xưởng may.',
            'contact_person.required' => 'Vui lòng nhập tên người liên hệ.',
            'contact_phone.required' => 'Vui lòng nhập số điện thoại liên hệ.',
            'contact_email.email' => 'Email liên hệ không đúng định dạng.',
            'type.in' => 'Loại khách hàng không hợp lệ.',
        ];
    }
}
