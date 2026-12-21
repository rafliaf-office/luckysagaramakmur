<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('voyages', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('vessel_id')->constrained('vessels')->cascadeOnUpdate()->restrictOnDelete();
            $table->foreignId('agent_id')->constrained('partners')->cascadeOnUpdate()->restrictOnDelete();
            $table->string('voyage_number', 50)->index();
            $table->enum('operation_type', ['discharge', 'loading', 'both'])->default('discharge');
            $table->string('berth_location', 100)->nullable();
            $table->dateTime('eta')->nullable();
            $table->dateTime('ata')->nullable();
            $table->dateTime('etd')->nullable();
            $table->dateTime('atd')->nullable();
            $table->dateTime('commence_work_at')->nullable();
            $table->dateTime('complete_work_at')->nullable();
            $table->enum('status', ['scheduled', 'anchored', 'berthed', 'working', 'completed', 'departed'])
                ->default('scheduled')
                ->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('voyage_documents', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('voyage_id')->constrained('voyages')->cascadeOnDelete();
            $table->foreignId('document_type_id')->constrained('document_types')->restrictOnDelete();
            $table->string('document_number', 100)->nullable();
            $table->date('issued_date')->nullable();
            $table->date('expiry_date')->nullable();
            $table->string('file_path')->nullable();
            $table->enum('verification_status', ['missing', 'uploaded', 'verified', 'rejected', 'expired'])
                ->default('missing')
                ->index();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('verified_at')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();

            $table->unique(['voyage_id', 'document_type_id']);
        });

        Schema::create('statement_of_facts', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('voyage_id')->constrained('voyages')->cascadeOnDelete();
            $table->dateTime('event_time')->index();
            $table->enum('event_category', ['navigation', 'operation', 'weather_delay', 'equipment_delay', 'customs', 'other'])
                ->default('operation');
            $table->text('description');
            $table->foreignId('recorded_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('statement_of_facts');
        Schema::dropIfExists('voyage_documents');
        Schema::dropIfExists('voyages');
    }
};
