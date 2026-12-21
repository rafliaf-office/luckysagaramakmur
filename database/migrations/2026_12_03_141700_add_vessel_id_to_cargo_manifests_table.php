<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('cargo_manifests', 'vessel_id')) {
            Schema::table('cargo_manifests', function (Blueprint $table): void {
                $table->foreignId('vessel_id')
                    ->nullable()
                    ->after('voyage_id')
                    ->constrained('vessels')
                    ->cascadeOnDelete();
            });
        }

        // Backfill vessel_id on existing cargo_manifests from their parent voyage
        DB::statement('UPDATE cargo_manifests cm INNER JOIN voyages v ON v.id = cm.voyage_id SET cm.vessel_id = v.vessel_id WHERE cm.vessel_id IS NULL');
    }

    public function down(): void
    {
        if (Schema::hasColumn('cargo_manifests', 'vessel_id')) {
            Schema::table('cargo_manifests', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('vessel_id');
            });
        }
    }
};
