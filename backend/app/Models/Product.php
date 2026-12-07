<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'sku',
        'name',
        'brand',
        'category',
        'specifications',
        'list_price',
        'floor_price',
        'warranty_months',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'specifications' => 'array',
            'list_price' => 'decimal:2',
            'floor_price' => 'decimal:2',
            'warranty_months' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function quotationItems(): HasMany
    {
        return $this->hasMany(QuotationItem::class);
    }
}
