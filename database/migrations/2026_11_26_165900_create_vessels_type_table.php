<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('vessels_type')) {
            Schema::create('vessels_type', function (Blueprint $table): void {
                $table->id();
                $table->string('code', 40)->unique();
                $table->string('name', 100)->unique();
                $table->timestamps();
            });
        }

        if (! Schema::hasColumn('vessels', 'vessel_type_id')) {
            Schema::table('vessels', function (Blueprint $table): void {
                $table->foreignId('vessel_type_id')
                    ->nullable()
                    ->after('flag')
                    ->constrained('vessels_type')
                    ->nullOnDelete();
            });
        }

        // Populate vessels_type from existing distinct vessel_type values in vessels
        $existingTypes = DB::table('vessels')
            ->whereNotNull('vessel_type')
            ->where('vessel_type', '!=', '')
            ->distinct()
            ->pluck('vessel_type');

        $now = now();
        foreach ($existingTypes as $typeName) {
            $trimmed = trim((string) $typeName);
            if ($trimmed === '') {
                continue;
            }
            $code = Str::upper(Str::slug($trimmed, '_'));
            $existingId = DB::table('vessels_type')->where('name', $trimmed)->value('id');
            if (! $existingId) {
                $existingId = DB::table('vessels_type')->insertGetId([
                    'code' => $code,
                    'name' => $trimmed,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }

            DB::table('vessels')
                ->where('vessel_type', $typeName)
                ->update(['vessel_type_id' => $existingId]);
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('vessels', 'vessel_type_id')) {
            Schema::table('vessels', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('vessel_type_id');
            });
        }

        Schema::dropIfExists('vessels_type');
    }
};
