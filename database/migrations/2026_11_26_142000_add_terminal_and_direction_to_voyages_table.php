<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('voyages', function (Blueprint $table): void {
            if (! Schema::hasColumn('voyages', 'terminal_id')) {
                $table->unsignedInteger('terminal_id')->nullable()->after('agent_id');
            }
            if (! Schema::hasColumn('voyages', 'berth_direction')) {
                $table->string('berth_direction', 40)->nullable()->after('berth_location');
            }
        });
    }

    public function down(): void
    {
        Schema::table('voyages', function (Blueprint $table): void {
            if (Schema::hasColumn('voyages', 'berth_direction')) {
                $table->dropColumn('berth_direction');
            }
            if (Schema::hasColumn('voyages', 'terminal_id')) {
                $table->dropColumn('terminal_id');
            }
        });
    }
};
