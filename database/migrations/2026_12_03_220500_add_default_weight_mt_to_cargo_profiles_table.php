<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cargo_profiles', function (Blueprint $table): void {
            $table->double('default_weight_mt')->nullable()->after('default_primary_unit');
        });
    }

    public function down(): void
    {
        Schema::table('cargo_profiles', function (Blueprint $table): void {
            $table->dropColumn('default_weight_mt');
        });
    }
};
