<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('deliveries', function (Blueprint $table): void {
            $table->double('qty_delivered')->default(0)->change();
            $table->double('secondary_qty')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('deliveries', function (Blueprint $table): void {
            $table->decimal('qty_delivered', 14, 2)->default(0)->change();
            $table->decimal('secondary_qty', 14, 2)->nullable()->change();
        });
    }
};
