<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cargo_manifests', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('voyage_id')->constrained('voyages')->cascadeOnDelete();
            $table->foreignId('cargo_profile_id')->constrained('cargo_profiles')->restrictOnDelete();
            $table->foreignId('consignee_id')->constrained('partners')->restrictOnDelete();
            $table->string('bl_number', 100)->index();
            $table->text('reference_numbers')->nullable();
            $table->string('cargo_category', 80);
            $table->string('commodity_name');
            $table->decimal('manifest_qty', 14, 2)->default(0);
            $table->string('unit_type', 30);
            $table->decimal('manifest_secondary_qty', 14, 2)->nullable();
            $table->string('secondary_unit_type', 30)->nullable();
            $table->decimal('manifest_weight_mt', 14, 3)->default(0);
            $table->string('origin_port', 100)->nullable();
            $table->string('destination_port', 100)->nullable();
            $table->timestamps();
        });

        Schema::create('cargo_specifications', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('manifest_id')->constrained('cargo_manifests')->cascadeOnDelete();
            $table->string('spec_label', 100);
            $table->string('nomat_code', 80)->nullable();
            $table->timestamps();
        });

        Schema::create('cargo_units', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('manifest_id')->constrained('cargo_manifests')->cascadeOnDelete();
            $table->string('unit_identifier', 80)->index();
            $table->string('container_size', 30)->nullable();
            $table->string('seal_number', 60)->nullable();
            $table->decimal('gross_weight_kg', 12, 2)->default(0);
            $table->string('hatch_number', 30)->nullable();
            $table->string('condition_status', 40)->default('good');
            $table->text('damage_notes')->nullable();
            $table->string('photo_before_path')->nullable();
            $table->string('photo_after_path')->nullable();
            $table->string('current_status', 40)->default('on_vessel')->index();
            $table->dateTime('discharged_at')->nullable();
            $table->foreignId('tally_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('bulk_tally_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('manifest_id')->constrained('cargo_manifests')->cascadeOnDelete();
            $table->date('work_date')->index();
            $table->enum('shift_number', ['1', '2', '3'])->default('1');
            $table->string('hatch_number', 30)->nullable();
            $table->string('equipment_used', 100)->nullable();
            $table->decimal('weight_mt', 14, 3)->default(0);
            $table->enum('measurement_method', ['weighbridge', 'draft_survey', 'flow_meter', 'grab_estimate'])
                ->default('weighbridge');
            $table->foreignId('tally_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bulk_tally_logs');
        Schema::dropIfExists('cargo_units');
        Schema::dropIfExists('cargo_specifications');
        Schema::dropIfExists('cargo_manifests');
    }
};
