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
        Schema::create('truck_vendors', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('partner_id')->nullable()->constrained('partners')->nullOnDelete();
            $table->string('code', 40)->unique();
            $table->string('name', 255);
            $table->string('pic_name', 120)->nullable();
            $table->string('pic_phone', 40)->nullable();
            $table->text('address')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Backfill existing transporter partners into truck_vendors
        $transporters = DB::table('partners')
            ->where('partner_type', 'transporter')
            ->orderBy('id')
            ->get();

        $now = now();
        foreach ($transporters as $partner) {
            DB::table('truck_vendors')->insert([
                'partner_id' => $partner->id,
                'code' => $partner->code,
                'name' => $partner->name,
                'pic_name' => $partner->pic_name,
                'pic_phone' => $partner->pic_phone,
                'address' => $partner->address,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('truck_vendors');
    }
};
