<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('partners', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->enum('partner_type', ['shipping_line', 'agent', 'consignee', 'shipper', 'transporter'])->index();
            $table->string('npwp', 40)->nullable();
            $table->text('address')->nullable();
            $table->string('pic_name')->nullable();
            $table->string('pic_phone', 40)->nullable();
            $table->timestamps();
        });

        Schema::create('vessels', function (Blueprint $table): void {
            $table->id();
            $table->string('imo_number', 30)->nullable()->unique();
            $table->string('vessel_name')->index();
            $table->string('call_sign', 30)->nullable();
            $table->string('flag', 60)->nullable();
            $table->string('vessel_type', 60)->nullable();
            $table->decimal('gross_tonnage', 12, 2)->default(0);
            $table->decimal('dwt', 12, 2)->default(0);
            $table->timestamps();
        });

        Schema::create('document_types', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name');
            $table->enum('category', ['kepelabuhanan', 'bea_cukai', 'operasional', 'muatan'])->index();
            $table->boolean('is_mandatory')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('cargo_profiles', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->enum('handling_mode', ['packaged_default', 'container', 'bulk'])->default('packaged_default')->index();
            $table->string('default_primary_unit', 30);
            $table->boolean('use_secondary_unit')->default(false);
            $table->string('default_secondary_unit', 30)->nullable();
            $table->boolean('require_weighbridge')->default(false);
            $table->string('spec_label', 60)->default('Spesifikasi');
            $table->string('ref_label', 60)->default('B/L');
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cargo_profiles');
        Schema::dropIfExists('document_types');
        Schema::dropIfExists('vessels');
        Schema::dropIfExists('partners');
    }
};
