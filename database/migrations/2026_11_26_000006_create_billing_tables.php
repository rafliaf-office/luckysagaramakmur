<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_tariffs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('partner_id')->nullable()->constrained('partners')->nullOnDelete();
            $table->string('contract_number', 80)->nullable();
            $table->string('service_code', 40)->index();
            $table->string('service_name');
            $table->string('cargo_category', 80)->nullable();
            $table->enum('billing_unit', ['mt', 'unit', 'box_20ft', 'box_40ft', 'hour', 'shift', 'trip', 'day', 'lumpsum'])
                ->default('mt');
            $table->decimal('unit_price', 15, 2)->default(0);
            $table->boolean('is_taxable_ppn')->default(true);
            $table->decimal('pph23_rate', 5, 2)->default(2.00);
            $table->date('effective_from')->nullable();
            $table->date('effective_until')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('equipment_usages', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('voyage_id')->constrained('voyages')->cascadeOnDelete();
            $table->foreignId('manifest_id')->nullable()->constrained('cargo_manifests')->nullOnDelete();
            $table->foreignId('tariff_id')->constrained('service_tariffs')->restrictOnDelete();
            $table->string('equipment_name');
            $table->dateTime('start_time');
            $table->dateTime('end_time')->nullable();
            $table->decimal('duration_qty', 10, 2)->default(1);
            $table->string('operator_name', 100)->nullable();
            $table->boolean('is_billed')->default(false)->index();
            $table->text('notes')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('invoices', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('voyage_id')->constrained('voyages')->restrictOnDelete();
            $table->foreignId('bill_to_partner_id')->constrained('partners')->restrictOnDelete();
            $table->string('proforma_number', 80)->unique();
            $table->string('invoice_number', 80)->nullable()->unique();
            $table->string('tax_invoice_number', 80)->nullable();
            $table->date('issue_date')->nullable();
            $table->date('due_date')->nullable();
            $table->decimal('subtotal_amount', 16, 2)->default(0);
            $table->decimal('discount_amount', 16, 2)->default(0);
            $table->decimal('ppn_rate', 5, 2)->default(11.00);
            $table->decimal('ppn_amount', 16, 2)->default(0);
            $table->decimal('pph23_amount', 16, 2)->default(0);
            $table->decimal('grand_total', 16, 2)->default(0);
            $table->decimal('net_receivable', 16, 2)->storedAs('COALESCE(grand_total, 0) - COALESCE(pph23_amount, 0)');
            $table->decimal('paid_amount', 16, 2)->default(0);
            $table->enum('status', ['draft_proforma', 'waiting_approval', 'issued', 'partial_paid', 'paid', 'overdue', 'void'])
                ->default('draft_proforma')
                ->index();
            $table->string('basp_file_path')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('approved_at')->nullable();
            $table->timestamps();
        });

        Schema::create('invoice_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('invoice_id')->constrained('invoices')->cascadeOnDelete();
            $table->foreignId('tariff_id')->nullable()->constrained('service_tariffs')->nullOnDelete();
            $table->enum('reference_type', ['manifest_bulk', 'manifest_unit', 'equipment', 'delivery', 'storage', 'manual'])
                ->default('manual');
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->string('description');
            $table->decimal('qty', 14, 3)->default(1);
            $table->string('billing_unit', 30)->default('mt');
            $table->decimal('unit_price', 15, 2)->default(0);
            $table->decimal('line_total', 16, 2)->storedAs('ROUND(COALESCE(qty, 0) * COALESCE(unit_price, 0), 2)');
            $table->boolean('is_taxable_ppn')->default(true);
            $table->timestamps();
        });

        Schema::create('invoice_payments', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('invoice_id')->constrained('invoices')->cascadeOnDelete();
            $table->date('payment_date');
            $table->decimal('amount_paid', 16, 2);
            $table->string('payment_method', 60);
            $table->string('bank_account_name', 120)->nullable();
            $table->string('reference_number', 100)->nullable();
            $table->string('pph23_withholding_slip', 100)->nullable();
            $table->string('proof_file_path')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invoice_payments');
        Schema::dropIfExists('invoice_items');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('equipment_usages');
        Schema::dropIfExists('service_tariffs');
    }
};
