<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CargoManifest;
use App\Models\Delivery;
use App\Models\Invoice;
use App\Models\Voyage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $voyages = Voyage::with(['vessel', 'agent', 'documents.documentType'])
            ->orderBy('id', 'asc')
            ->get()
            ->sortByDesc('voyage_number', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        $manifests = CargoManifest::with(['voyage.vessel', 'cargoProfile', 'consignee'])
            ->withSum('deliveries as delivered_primary_sum', 'qty_delivered')
            ->withSum('deliveries as delivered_net_kg_sum', 'net_weight_kg')
            ->withSum('bulkTallyLogs as bulk_tally_mt_sum', 'weight_mt')
            ->orderBy('id', 'asc')
            ->get();

        $voyageList = $voyages->map(static function (Voyage $v): array {
            $doc = $v->documentCompleteness();

            return [
                'id' => $v->id,
                'vessel_id' => $v->vessel_id,
                'voyage_number' => $v->voyage_number,
                'vessel_name' => $v->vessel?->vessel_name,
                'agent_name' => $v->agent?->name,
                'berth_location' => $v->berth_location,
                'operation_type' => $v->operation_type,
                'status' => $v->status,
                'eta' => $v->eta?->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
                'completeness' => $doc,
            ];
        })->values();

        $manifestList = [];
        $shrinkageAlerts = [];

        foreach ($manifests as $m) {
            $isBulk = $m->cargoProfile?->isBulk() ?? false;
            $delivered = (float) ($m->delivered_primary_sum ?? 0);
            $balance = max(0.0, (float) $m->manifest_qty - $delivered);

            $shrink = null;
            if ($isBulk) {
                $targetMt = (float) $m->manifest_weight_mt;
                $tallyMt = (float) ($m->bulk_tally_mt_sum ?? 0);
                $truckMt = (float) ($m->delivered_net_kg_sum ?? 0) / 1000;
                $realizedMt = $tallyMt > 0 ? $tallyMt : $truckMt;
                $diffMt = $targetMt - $realizedMt;
                $shrinkagePct = $targetMt > 0 ? ($diffMt / $targetMt) * 100 : 0.0;
                $shrink = [
                    'target_mt' => $targetMt,
                    'tally_mt' => $tallyMt,
                    'truck_mt' => $truckMt,
                    'realized_mt' => $realizedMt,
                    'diff_mt' => $diffMt,
                    'shrinkage_pct' => round($shrinkagePct, 2),
                    'is_alert' => $shrinkagePct > 0.5,
                ];
            }

            $item = [
                'id' => $m->id,
                'vessel_id' => $m->vessel_id ?? $m->voyage?->vessel_id,
                'voyage_id' => $m->voyage_id,
                'bl_number' => $m->bl_number,
                'commodity_name' => $m->commodity_name,
                'vessel_name' => $m->voyage?->vessel?->vessel_name,
                'voyage_number' => $m->voyage?->voyage_number,
                'consignee_name' => $m->consignee?->name,
                'profile_code' => $m->cargoProfile?->code,
                'handling_mode' => $m->cargoProfile?->handling_mode,
                'manifest_qty' => (float) $m->manifest_qty,
                'unit_type' => $m->unit_type,
                'delivered_qty' => $delivered,
                'balance_qty' => $balance,
                'shrinkage' => $shrink,
            ];

            $manifestList[] = $item;
            if ($shrink !== null && $shrink['is_alert']) {
                $shrinkageAlerts[] = $item;
            }
        }

        $docAlerts = $voyages->sum(static fn (Voyage $v): int => $v->documentCompleteness()['missing_or_expired']);

        $outstanding = (float) Invoice::whereNotIn('status', ['paid', 'void'])
            ->selectRaw('COALESCE(SUM(net_receivable - paid_amount), 0) as outstanding')
            ->value('outstanding');

        return response()->json([
            'status' => 'success',
            'message' => 'Ringkasan dashboard PBM berhasil dimuat.',
            'data' => [
                'stats' => [
                    'active_voyages' => Voyage::whereIn('status', ['scheduled', 'anchored', 'berthed', 'working'])->count(),
                    'total_deliveries' => Delivery::count(),
                    'total_deliveries_today' => Delivery::whereDate('work_date', now('Asia/Jakarta')->toDateString())->count(),
                    'doc_alerts' => $docAlerts,
                    'outstanding_receivable' => $outstanding,
                    'shrinkage_alerts_count' => count($shrinkageAlerts),
                ],
                'shrinkage_alerts' => $shrinkageAlerts,
                'voyages' => $voyageList,
                'manifests' => $manifestList,
                'user' => $request->user()->toRbacArray(),
            ],
        ]);
    }
}
