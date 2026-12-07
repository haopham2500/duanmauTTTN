<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('sku', 100)->unique();
            $table->string('name');
            $table->string('brand', 100)->index();
            $table->enum('category', ['machine', 'spare_part'])->index();
            $table->json('specifications')->nullable();
            $table->decimal('list_price', 15, 2);
            $table->decimal('floor_price', 15, 2);
            $table->unsignedInteger('warranty_months')->default(12);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
