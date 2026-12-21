<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('delivery_orders', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('manifest_id')->constrained('cargo_manifests')->cascadeOnDelete();
            $table->string('do_number', 80)->unique();
            $table->foreignId('transporter_id')->constrained('partners')->restrictOnDelete();
            $table->decimal('allocated_qty', 14, 2)->default(0);
            $table->decimal('allocated_weight_mt', 14, 3)->default(0);
            $table->date('valid_until')->nullable();
            $table->text('destination_address')->nullable();
            $table->enum('status', ['open', 'partial', 'completed', 'expired', 'cancelled'])
                ->default('open')
                ->index();
            $table->timestamps();
        });

        Schema::create('deliveries', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('delivery_order_id')->constrained('delivery_orders')->cascadeOnDelete();
            $table->unsignedInteger('trip_sequence');
            $table->date('work_date')->index();
            $table->enum('shift_number', ['1', '2', '3'])->default('1')->index();
            $table->foreignId('transporter_id')->constrained('partners')->restrictOnDelete();
            $table->string('sj_number', 80)->unique();
            $table->uuid('qr_token')->unique();
            $table->string('truck_plate', 30)->index();
            $table->string('driver_name', 100)->nullable();
            $table->string('driver_phone', 40)->nullable();
            $table->decimal('qty_delivered', 14, 2)->default(0);
            $table->decimal('secondary_qty', 14, 2)->nullable();
            $table->decimal('gross_weight_kg', 12, 2)->default(0);
            $table->decimal('tare_weight_kg', 12, 2)->default(0);
            $table->decimal('net_weight_kg', 12, 2)->storedAs('COALESCE(gross_weight_kg, 0) - COALESCE(tare_weight_kg, 0)');
            $table->dateTime('gate_in_at')->nullable();
            $table->dateTime('gate_out_at')->nullable();
            $table->dateTime('arrived_at')->nullable();
            $table->string('pod_receiver_name', 120)->nullable();
            $table->string('pod_photo_path')->nullable();
            $table->enum('status', ['loading', 'in_transit', 'delivered', 'dispute'])
                ->default('loading')
                ->index();
            $table->foreignId('security_out_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('delivery_unit_details', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('delivery_id')->constrained('deliveries')->cascadeOnDelete();
            $table->foreignId('cargo_unit_id')->constrained('cargo_units')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['delivery_id', 'cargo_unit_id']);
        });

        Schema::create('delivery_specifications', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('delivery_id')->constrained('deliveries')->cascadeOnDelete();
            $table->foreignId('specification_id')->constrained('cargo_specifications')->cascadeOnDelete();
            $table->decimal('qty_split', 14, 2)->nullable();
            $table->timestamps();

            $table->unique(['delivery_id', 'specification_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('delivery_specifications');
        Schema::dropIfExists('delivery_unit_details');
        Schema::dropIfExists('deliveries');
        Schema::dropIfExists('delivery_orders');
    }
};
