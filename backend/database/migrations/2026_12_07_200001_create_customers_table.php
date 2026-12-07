<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customers', function (Blueprint $table) {
            $table->id();
            $table->string('company_name');
            $table->string('tax_code', 50)->nullable()->index();
            $table->string('address')->nullable();
            $table->string('factory_scale', 100)->nullable();
            $table->string('contact_person');
            $table->string('contact_phone', 20);
            $table->string('contact_email')->nullable();
            $table->enum('type', ['new', 'potential', 'loyal'])->default('new')->index();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['assigned_to', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customers');
    }
};
