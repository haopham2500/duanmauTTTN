<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_code', 50)->unique();
            $table->foreignId('quotation_id')->unique()->constrained('quotations')->restrictOnDelete();
            $table->foreignId('customer_id')->constrained('customers')->restrictOnDelete();
            $table->foreignId('sales_id')->constrained('users')->restrictOnDelete();
            $table->decimal('total_amount', 15, 2);
            $table->enum('status', ['confirmed', 'delivering', 'completed', 'cancelled'])->default('confirmed')->index();
            $table->dateTime('confirmed_at');
            $table->timestamps();

            $table->index(['sales_id', 'status', 'confirmed_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
