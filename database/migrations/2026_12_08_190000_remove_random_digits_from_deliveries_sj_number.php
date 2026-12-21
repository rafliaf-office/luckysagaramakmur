<?php

declare(strict_types=1);

use Carbon\Carbon;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function (): void {
            $deliveries = DB::table('deliveries')
                ->orderBy('id')
                ->get(['id', 'sj_number', 'created_at']);

            if ($deliveries->isEmpty()) {
                return;
            }

            // Pass 1: temporary unique keys to avoid any collision during re-numbering
            foreach ($deliveries as $row) {
                DB::table('deliveries')
                    ->where('id', $row->id)
                    ->update(['sj_number' => 'TMP-SJ-' . $row->id]);
            }

            // Pass 2: assign clean SJ-YYMMDD-NNN numbers grouped per date prefix
            $countersByDate = [];
            foreach ($deliveries as $row) {
                if (preg_match('/^SJ-(\d{6})-/i', (string) $row->sj_number, $m)) {
                    $dateKey = $m[1];
                } elseif (! empty($row->created_at)) {
                    $dateKey = Carbon::parse((string) $row->created_at, 'Asia/Jakarta')->format('ymd');
                } else {
                    $dateKey = now('Asia/Jakarta')->format('ymd');
                }

                $countersByDate[$dateKey] = ($countersByDate[$dateKey] ?? 0) + 1;
                $newSj = sprintf('SJ-%s-%03d', $dateKey, $countersByDate[$dateKey]);

                DB::table('deliveries')
                    ->where('id', $row->id)
                    ->update(['sj_number' => $newSj]);
            }
        });
    }

    public function down(): void
    {
        // One-way cleanup of random digits in sj_number
    }
};
