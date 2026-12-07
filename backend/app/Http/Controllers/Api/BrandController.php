<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Brand\StoreBrandRequest;
use App\Http\Requests\Brand\UpdateBrandRequest;
use App\Models\Brand;
use App\Services\BrandService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class BrandController extends Controller
{
    public function __construct(private readonly BrandService $brandService) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Brand::class);

        return response()->json(
            $this->brandService->listBrands($request->only(['search', 'is_active', 'per_page']))
        );
    }

    public function store(StoreBrandRequest $request): JsonResponse
    {
        Gate::authorize('create', Brand::class);

        $brand = $this->brandService->createBrand($request->validated());

        return response()->json([
            'message' => 'Thêm thương hiệu mới thành công.',
            'data' => $brand,
        ], 201);
    }

    public function update(UpdateBrandRequest $request, int $id): JsonResponse
    {
        Gate::authorize('update', Brand::class);

        $brand = $this->brandService->updateBrand($id, $request->validated());

        return response()->json([
            'message' => 'Cập nhật thương hiệu thành công.',
            'data' => $brand,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        Gate::authorize('delete', Brand::class);

        $this->brandService->deleteBrand($id);

        return response()->json([
            'message' => 'Đã xóa thương hiệu.',
        ]);
    }
}
