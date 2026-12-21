<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $voyages = DB::table('voyages')->select('id', 'voyage_number')->get();

        foreach ($voyages as $voyage) {
            $raw = trim((string) $voyage->voyage_number);
            $cleaned = trim((string) preg_replace('/^(?:VOYAGE|VOY\.?|#)\s*/i', '', $raw));

            if ($cleaned !== '' && $cleaned !== $raw) {
                DB::table('voyages')
                    ->where('id', $voyage->id)
                    ->update(['voyage_number' => $cleaned]);
            }
        }
    }

    public function down(): void
    {
        // No-op: original prefix formatting is not restored
    }
};
