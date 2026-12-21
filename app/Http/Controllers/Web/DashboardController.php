<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\CargoManifest;
use App\Models\Delivery;
use App\Models\Invoice;
use App\Models\Voyage;
use Illuminate\View\View;

class DashboardController extends Controller
{
    public function index(): View
    {
        $voyages = Voyage::with(['vessel', 'agent', 'documents.documentType'])
            ->latest('eta')
            ->take(8)
            ->get();

        $manifests = CargoManifest::with(['voyage.vessel', 'cargoProfile', 'consignee'])
            ->latest()
            ->take(8)
            ->get();

        $shrinkageAlerts = $manifests->filter(function (CargoManifest $manifest): bool {
            if (! ($manifest->cargoProfile?->isBulk() ?? false)) {
                return false;
            }

            return $manifest->shrinkageStats()['is_alert'];
        });

        $docAlertsCount = $voyages->sum(fn (Voyage $v): int => $v->documentCompleteness()['missing_or_expired']);

        $stats = [
            'active_voyages' => Voyage::whereIn('status', ['scheduled', 'anchored', 'berthed', 'working'])->count(),
            'total_deliveries_today' => Delivery::whereDate('work_date', now('Asia/Jakarta')->toDateString())->count(),
            'total_deliveries' => Delivery::count(),
            'doc_alerts' => $docAlertsCount,
            'outstanding_receivable' => (float) Invoice::whereNotIn('status', ['paid', 'void'])
                ->selectRaw('COALESCE(SUM(net_receivable - paid_amount), 0) as outstanding')
                ->value('outstanding'),
            'shrinkage_alerts_count' => $shrinkageAlerts->count(),
        ];

        $recentDeliveries = Delivery::with(['deliveryOrder.manifest.voyage.vessel', 'transporter', 'specifications'])
            ->latest('work_date')
            ->latest('id')
            ->take(8)
            ->get();

        return view('pbm.dashboard', compact('stats', 'voyages', 'manifests', 'shrinkageAlerts', 'recentDeliveries'));
    }
}
