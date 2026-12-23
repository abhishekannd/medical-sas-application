<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_number', 50)->unique();
            $table->foreignId('order_id')->unique()->constrained('orders')->cascadeOnDelete();
            $table->foreignId('buyer_id')->constrained('users');
            $table->foreignId('generated_by')->constrained('users');
            $table->string('billing_entity_name')->default('SS Pharma');
            $table->string('billing_entity_gstin', 30);
            $table->string('billing_entity_dl_no', 100);
            $table->text('billing_entity_address');
            $table->string('billing_entity_state', 100);
            $table->string('billing_entity_phone', 30)->nullable();
            $table->string('billing_entity_email', 120)->nullable();
            $table->string('buyer_business_name');
            $table->string('buyer_gstin', 30)->nullable();
            $table->string('buyer_dl_no', 100)->nullable();
            $table->text('buyer_address')->nullable();
            $table->string('buyer_state', 100)->nullable();
            $table->decimal('subtotal', 12, 2);
            $table->decimal('cgst_amount', 12, 2)->default(0);
            $table->decimal('sgst_amount', 12, 2)->default(0);
            $table->decimal('igst_amount', 12, 2)->default(0);
            $table->decimal('tax_amount', 12, 2);
            $table->decimal('round_off', 6, 2)->default(0);
            $table->decimal('grand_total', 12, 2);
            $table->enum('payment_status', ['unpaid', 'partial', 'paid'])->default('unpaid');
            $table->decimal('paid_amount', 12, 2)->default(0);
            $table->string('payment_mode', 40)->nullable();
            $table->string('payment_reference', 120)->nullable();
            $table->timestamp('issued_at');
            $table->date('due_date')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['buyer_id', 'payment_status']);
        });

        Schema::create('invoice_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained('invoices')->cascadeOnDelete();
            $table->string('medicine_name');
            $table->string('company_name');
            $table->string('hsn_code', 20)->default('3004');
            $table->string('pack_size', 60)->nullable();
            $table->string('batch_number', 60)->nullable();
            $table->date('expiry_date')->nullable();
            $table->decimal('mrp', 10, 2);
            $table->decimal('unit_price', 10, 2);
            $table->unsignedInteger('quantity');
            $table->decimal('gst_rate', 5, 2);
            $table->decimal('taxable_amount', 12, 2);
            $table->decimal('cgst_amount', 12, 2)->default(0);
            $table->decimal('sgst_amount', 12, 2)->default(0);
            $table->decimal('igst_amount', 12, 2)->default(0);
            $table->decimal('line_total', 12, 2);
            $table->timestamps();
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained('invoices')->cascadeOnDelete();
            $table->foreignId('buyer_id')->constrained('users');
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('amount', 12, 2);
            $table->string('mode', 40);
            $table->string('reference_no', 120)->nullable();
            $table->enum('status', ['pending', 'completed', 'failed'])->default('completed');
            $table->text('notes')->nullable();
            $table->timestamp('paid_at');
            $table->timestamps();
        });

        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->enum('channel', ['in_app', 'sms', 'whatsapp', 'email'])->default('in_app');
            $table->string('recipient')->nullable();
            $table->string('event_type', 60);
            $table->string('title');
            $table->text('message');
            $table->json('meta')->nullable();
            $table->enum('status', ['queued', 'sent', 'read', 'failed'])->default('sent');
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'channel', 'status']);
        });

        Schema::create('platform_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->text('value')->nullable();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('platform_settings');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('invoice_items');
        Schema::dropIfExists('invoices');
    }
};
