<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Product\StoreProductRequest;
use App\Http\Requests\Product\UpdateProductRequest;
use App\Models\Product;
use App\Services\ProductService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ProductController extends Controller
{
    public function __construct(private readonly ProductService $productService) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', Product::class);

        return response()->json([
            'products' => $this->productService->listProducts(
                $request->only(['search', 'brand', 'category', 'is_active', 'per_page'])
            ),
            'brands' => $this->productService->listBrands(),
        ]);
    }

    public function show(int $id): JsonResponse
    {
        Gate::authorize('viewAny', Product::class);

        return response()->json([
            'data' => $this->productService->findById($id),
        ]);
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        Gate::authorize('create', Product::class);

        $product = $this->productService->createProduct($request->validated());

        return response()->json([
            'message' => 'Thêm sản phẩm mới thành công.',
            'data' => $product,
        ], 201);
    }

    public function update(UpdateProductRequest $request, int $id): JsonResponse
    {
        Gate::authorize('update', Product::class);

        $product = $this->productService->updateProduct($id, $request->validated());

        return response()->json([
            'message' => 'Cập nhật sản phẩm thành công.',
            'data' => $product,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        Gate::authorize('delete', Product::class);

        $this->productService->deleteProduct($id);

        return response()->json([
            'message' => 'Đã xóa sản phẩm.',
        ]);
    }
}
