<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpException;

class BrandService
{
    public function listBrands(array $filters = []): LengthAwarePaginator
    {
        $query = Brand::query()->orderBy('name');

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('origin_country', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if (isset($filters['is_active']) && $filters['is_active'] !== '') {
            $query->where('is_active', filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN));
        }

        $paginator = $query->paginate((int) ($filters['per_page'] ?? 50));

        $productCounts = Product::query()
            ->selectRaw('brand, COUNT(*) as total')
            ->groupBy('brand')
            ->pluck('total', 'brand');

        $paginator->getCollection()->transform(function (Brand $brand) use ($productCounts) {
            $brand->setAttribute('products_count', (int) ($productCounts[$brand->name] ?? 0));

            return $brand;
        });

        return $paginator;
    }

    public function createBrand(array $data): Brand
    {
        $name = trim($data['name']);

        return Brand::create([
            'name' => $name,
            'slug' => Str::slug($name),
            'origin_country' => $data['origin_country'] ?? null,
            'description' => $data['description'] ?? null,
            'is_active' => $data['is_active'] ?? true,
        ]);
    }

    public function updateBrand(int $id, array $data): Brand
    {
        return DB::transaction(function () use ($id, $data) {
            $brand = Brand::findOrFail($id);
            $oldName = $brand->name;
            $newName = isset($data['name']) ? trim($data['name']) : $brand->name;

            $brand->update([
                'name' => $newName,
                'slug' => Str::slug($newName),
                'origin_country' => array_key_exists('origin_country', $data) ? $data['origin_country'] : $brand->origin_country,
                'description' => array_key_exists('description', $data) ? $data['description'] : $brand->description,
                'is_active' => array_key_exists('is_active', $data) ? $data['is_active'] : $brand->is_active,
            ]);

            // Keep products.brand synced if brand name was renamed
            if ($newName !== $oldName) {
                Product::where('brand', $oldName)->update(['brand' => $newName]);
            }

            return $brand->fresh();
        });
    }

    public function deleteBrand(int $id): void
    {
        $brand = Brand::findOrFail($id);

        $inUseCount = Product::where('brand', $brand->name)->count();
        if ($inUseCount > 0) {
            throw new HttpException(
                422,
                "Không thể xóa thương hiệu \"{$brand->name}\" vì đang có {$inUseCount} sản phẩm thuộc thương hiệu này."
            );
        }

        $brand->delete();
    }
}
