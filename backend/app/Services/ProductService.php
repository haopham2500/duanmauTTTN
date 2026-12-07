<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class ProductService
{
    public function listProducts(array $filters = []): LengthAwarePaginator
    {
        $query = Product::query()->latest();

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('sku', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('brand', 'like', "%{$search}%");
            });
        }

        if (! empty($filters['brand'])) {
            $query->where('brand', $filters['brand']);
        }

        if (! empty($filters['category'])) {
            $query->where('category', $filters['category']);
        }

        if (isset($filters['is_active']) && $filters['is_active'] !== '') {
            $query->where('is_active', filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN));
        }

        return $query->paginate((int) ($filters['per_page'] ?? 15));
    }

    public function listBrands(): Collection
    {
        $catalogBrands = Brand::query()->where('is_active', true)->pluck('name');
        $productBrands = Product::query()->select('brand')->distinct()->pluck('brand');

        return $catalogBrands->merge($productBrands)->unique()->sort()->values();
    }

    public function findById(int $id): Product
    {
        return Product::findOrFail($id);
    }

    public function createProduct(array $data): Product
    {
        return Product::create([
            'sku' => strtoupper(trim($data['sku'])),
            'name' => $data['name'],
            'brand' => $data['brand'],
            'category' => $data['category'],
            'specifications' => $data['specifications'] ?? [],
            'list_price' => $data['list_price'],
            'floor_price' => $data['floor_price'],
            'warranty_months' => $data['warranty_months'] ?? 12,
            'is_active' => $data['is_active'] ?? true,
        ]);
    }

    public function updateProduct(int $id, array $data): Product
    {
        $product = Product::findOrFail($id);

        $product->update([
            'sku' => isset($data['sku']) ? strtoupper(trim($data['sku'])) : $product->sku,
            'name' => $data['name'] ?? $product->name,
            'brand' => $data['brand'] ?? $product->brand,
            'category' => $data['category'] ?? $product->category,
            'specifications' => array_key_exists('specifications', $data) ? $data['specifications'] : $product->specifications,
            'list_price' => $data['list_price'] ?? $product->list_price,
            'floor_price' => $data['floor_price'] ?? $product->floor_price,
            'warranty_months' => $data['warranty_months'] ?? $product->warranty_months,
            'is_active' => array_key_exists('is_active', $data) ? $data['is_active'] : $product->is_active,
        ]);

        return $product->fresh();
    }

    public function deleteProduct(int $id): void
    {
        $product = Product::findOrFail($id);
        $product->delete();
    }
}
