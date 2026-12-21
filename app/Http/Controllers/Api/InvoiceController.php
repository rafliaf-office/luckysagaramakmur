<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\InvoicePayment;
use App\Models\Partner;
use App\Models\ServiceTariff;
use App\Models\Voyage;
use App\Services\InvoiceBillingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

class InvoiceController extends Controller
{
    public function index(): JsonResponse
    {
        Gate::authorize('viewAny', Invoice::class);

        $invoices = Invoice::with(['voyage.vessel', 'billToPartner'])
            ->orderBy('id', 'asc')
            ->get()
            ->map(static fn (Invoice $inv): array => [
                'id' => $inv->id,
                'proforma_number' => $inv->proforma_number,
                'invoice_number' => $inv->invoice_number,
                'tax_invoice_number' => $inv->tax_invoice_number,
                'issue_date' => $inv->issue_date?->format('d/m/Y'),
                'due_date' => $inv->due_date?->format('d/m/Y'),
                'subtotal_amount' => (float) $inv->subtotal_amount,
                'ppn_amount' => (float) $inv->ppn_amount,
                'pph23_amount' => (float) $inv->pph23_amount,
                'grand_total' => (float) $inv->grand_total,
                'net_receivable' => (float) $inv->net_receivable,
                'paid_amount' => (float) $inv->paid_amount,
                'status' => $inv->status,
                'bill_to_partner' => $inv->billToPartner,
                'voyage' => [
                    'id' => $inv->voyage_id,
                    'voyage_number' => $inv->voyage?->voyage_number,
                    'vessel_name' => $inv->voyage?->vessel?->vessel_name,
                ],
            ])->values();

        return response()->json([
            'status' => 'success',
            'message' => 'Daftar invoice berhasil dimuat.',
            'data' => [
                'invoices' => $invoices,
                'voyages' => Voyage::with('vessel')->orderBy('eta', 'asc')->orderBy('id', 'asc')->get(),
                'partners' => Partner::orderBy('name')->get(),
            ],
        ]);
    }

    public function storeFromVoyage(Request $request, InvoiceBillingService $billingService): JsonResponse
    {
        Gate::authorize('create', Invoice::class);

        $validated = $request->validate([
            'voyage_id' => ['required', 'exists:voyages,id'],
            'bill_to_partner_id' => ['required', 'exists:partners,id'],
            'notes' => ['nullable', 'string'],
        ]);

        $voyage = Voyage::findOrFail($validated['voyage_id']);
        $invoice = $billingService->createProformaFromVoyage(
            $voyage,
            (int) $validated['bill_to_partner_id'],
            (int) $request->user()->id,
            $validated['notes'] ?? null
        );

        return response()->json([
            'status' => 'success',
            'message' => "Proforma {$invoice->proforma_number} berhasil digenerate.",
            'data' => ['invoice' => $invoice],
        ], Response::HTTP_CREATED);
    }

    public function show(Invoice $invoice): JsonResponse
    {
        Gate::authorize('view', $invoice);

        $invoice->load(['voyage.vessel', 'billToPartner', 'items.tariff', 'payments.recorder', 'creator', 'approver']);

        return response()->json([
            'status' => 'success',
            'message' => 'Detail invoice berhasil dimuat.',
            'data' => [
                'invoice' => [
                    'id' => $invoice->id,
                    'proforma_number' => $invoice->proforma_number,
                    'invoice_number' => $invoice->invoice_number,
                    'tax_invoice_number' => $invoice->tax_invoice_number,
                    'issue_date' => $invoice->issue_date?->format('d/m/Y'),
                    'due_date' => $invoice->due_date?->format('d/m/Y'),
                    'subtotal_amount' => (float) $invoice->subtotal_amount,
                    'discount_amount' => (float) $invoice->discount_amount,
                    'ppn_rate' => (float) $invoice->ppn_rate,
                    'ppn_amount' => (float) $invoice->ppn_amount,
                    'pph23_amount' => (float) $invoice->pph23_amount,
                    'grand_total' => (float) $invoice->grand_total,
                    'net_receivable' => (float) $invoice->net_receivable,
                    'paid_amount' => (float) $invoice->paid_amount,
                    'status' => $invoice->status,
                    'notes' => $invoice->notes,
                    'bill_to_partner' => $invoice->billToPartner,
                    'voyage' => $invoice->voyage,
                    'items' => $invoice->items,
                    'payments' => $invoice->payments->map(static fn ($p): array => [
                        'id' => $p->id,
                        'payment_date' => $p->payment_date?->format('d/m/Y'),
                        'amount_paid' => (float) $p->amount_paid,
                        'payment_method' => $p->payment_method,
                        'pph23_withholding_slip' => $p->pph23_withholding_slip,
                        'recorded_by_name' => $p->recorder?->name,
                    ])->values(),
                ],
                'tariffs' => ServiceTariff::where('is_active', true)->orderBy('service_name')->get(),
            ],
        ]);
    }

    public function storeItem(Request $request, Invoice $invoice): JsonResponse
    {
        Gate::authorize('update', $invoice);

        $validated = $request->validate([
            'tariff_id' => ['nullable', 'exists:service_tariffs,id'],
            'description' => ['required', 'string', 'max:255'],
            'qty' => ['required', 'numeric', 'min:0.001'],
            'billing_unit' => ['required', 'string', 'max:30'],
            'unit_price' => ['required', 'numeric', 'min:0'],
            'is_taxable_ppn' => ['nullable', 'boolean'],
        ]);

        InvoiceItem::create([
            'invoice_id' => $invoice->id,
            'tariff_id' => $validated['tariff_id'] ?? null,
            'reference_type' => 'manual',
            'description' => $validated['description'],
            'qty' => $validated['qty'],
            'billing_unit' => $validated['billing_unit'],
            'unit_price' => $validated['unit_price'],
            'is_taxable_ppn' => (bool) ($validated['is_taxable_ppn'] ?? true),
        ]);

        $invoice->recalculateTotals();

        return response()->json([
            'status' => 'success',
            'message' => 'Item tagihan ditambahkan dan total dihitung ulang.',
            'data' => ['invoice' => $invoice->fresh('items')],
        ], Response::HTTP_CREATED);
    }

    public function issue(Request $request, Invoice $invoice): JsonResponse
    {
        Gate::authorize('approve', $invoice);

        $validated = $request->validate([
            'tax_invoice_number' => ['nullable', 'string', 'max:80'],
            'discount_amount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $invoiceNumber = $invoice->invoice_number ?: sprintf(
            'INV-PBM-%s-%04d',
            now('Asia/Jakarta')->format('Ym'),
            $invoice->id
        );

        $invoice->update([
            'invoice_number' => $invoiceNumber,
            'tax_invoice_number' => $validated['tax_invoice_number'] ?? $invoice->tax_invoice_number,
            'discount_amount' => $validated['discount_amount'] ?? $invoice->discount_amount,
            'status' => 'issued',
            'approved_by' => $request->user()->id,
            'approved_at' => now('Asia/Jakarta'),
        ]);
        $invoice->recalculateTotals();

        return response()->json([
            'status' => 'success',
            'message' => "Invoice resmi {$invoiceNumber} diterbitkan.",
            'data' => ['invoice' => $invoice->fresh()],
        ]);
    }

    public function storePayment(Request $request, Invoice $invoice): JsonResponse
    {
        Gate::authorize('update', $invoice);

        $validated = $request->validate([
            'payment_date' => ['required', 'date'],
            'amount_paid' => ['required', 'numeric', 'min:1'],
            'payment_method' => ['required', 'string', 'max:60'],
            'bank_account_name' => ['nullable', 'string', 'max:120'],
            'reference_number' => ['nullable', 'string', 'max:100'],
            'pph23_withholding_slip' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string'],
        ]);

        InvoicePayment::create([
            ...$validated,
            'invoice_id' => $invoice->id,
            'recorded_by' => $request->user()->id,
        ]);

        $totalPaid = (float) $invoice->payments()->sum('amount_paid');
        $netReceivable = (float) $invoice->fresh()->net_receivable;

        $status = $invoice->status;
        if ($totalPaid >= $netReceivable && $netReceivable > 0) {
            $status = 'paid';
        } elseif ($totalPaid > 0) {
            $status = 'partial_paid';
        }

        $invoice->update([
            'paid_amount' => $totalPaid,
            'status' => $status,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Pembayaran invoice berhasil dicatat.',
            'data' => ['invoice' => $invoice->fresh('payments')],
        ], Response::HTTP_CREATED);
    }

    public function destroy(Invoice $invoice): JsonResponse
    {
        Gate::authorize('delete', $invoice);

        if ($invoice->payments()->exists()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tagihan tidak dapat dihapus karena sudah memiliki catatan pembayaran.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $invoice->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Tagihan berhasil dihapus.',
        ]);
    }
}
