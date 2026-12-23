<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('companies', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('code', 30)->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('medicines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('seller_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('company_id')->constrained('companies');
            $table->foreignId('category_id')->constrained('categories');
            $table->string('name');
            $table->string('composition')->nullable();
            $table->string('sku', 60)->nullable();
            $table->string('hsn_code', 20)->default('3004');
            $table->string('pack_size', 60)->default('10x10 Tablets');
            $table->string('batch_number', 60)->nullable();
            $table->date('expiry_date')->nullable();
            $table->decimal('mrp', 10, 2);
            $table->decimal('ptr', 10, 2);
            $table->decimal('gst_rate', 5, 2)->default(12.00);
            $table->unsignedInteger('stock_qty')->default(0);
            $table->unsignedInteger('min_order_qty')->default(1);
            $table->unsignedInteger('low_stock_threshold')->default(25);
            $table->boolean('is_active')->default(true);
            $table->text('description')->nullable();
            $table->timestamps();

            $table->index(['seller_id', 'is_active']);
            $table->index(['company_id', 'category_id']);
            $table->index(['name']);
            $table->index(['expiry_date']);
        });
    }

    public function down()
    {
        Schema::dropIfExists('medicines');
        Schema::dropIfExists('categories');
        Schema::dropIfExists('companies');
    }
};
