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
        Schema::table('cargo_profiles', function (Blueprint $table): void {
            $table->double('default_gross_weight_mt')->nullable()->after('default_weight_mt');
            $table->double('default_net_weight_mt')->nullable()->after('default_gross_weight_mt');
        });

        Schema::table('cargo_manifests', function (Blueprint $table): void {
            $table->double('manifest_gross_weight_mt')->nullable()->after('manifest_weight_mt');
            $table->double('manifest_net_weight_mt')->nullable()->after('manifest_gross_weight_mt');
        });

        DB::table('cargo_profiles')
            ->whereNotNull('default_weight_mt')
            ->update(['default_gross_weight_mt' => DB::raw('default_weight_mt')]);

        DB::table('cargo_manifests')
            ->where('manifest_weight_mt', '>', 0)
            ->update(['manifest_gross_weight_mt' => DB::raw('manifest_weight_mt')]);
    }

    public function down(): void
    {
        Schema::table('cargo_profiles', function (Blueprint $table): void {
            $table->dropColumn(['default_gross_weight_mt', 'default_net_weight_mt']);
        });

        Schema::table('cargo_manifests', function (Blueprint $table): void {
            $table->dropColumn(['manifest_gross_weight_mt', 'manifest_net_weight_mt']);
        });
    }
};
