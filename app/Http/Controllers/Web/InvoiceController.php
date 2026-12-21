<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\InvoicePayment;
use App\Models\Partner;
use App\Models\ServiceTariff;
use App\Models\Voyage;
use App\Services\InvoiceBillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\View\View;

class InvoiceController extends Controller
{
    public function index(): View
    {
        Gate::authorize('viewAny', Invoice::class);

        $invoices = Invoice::with(['voyage.vessel', 'billToPartner'])
            ->latest()
            ->paginate(15);

        $voyages = Voyage::with('vessel')->latest('eta')->get();
        $partners = Partner::orderBy('name')->get();

        return view('pbm.invoices.index', compact('invoices', 'voyages', 'partners'));
    }

    public function storeFromVoyage(Request $request, InvoiceBillingService $billingService): RedirectResponse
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

        return redirect()
            ->route('invoices.show', $invoice)
            ->with('success', "Proforma {$invoice->proforma_number} berhasil digenerate.");
    }

    public function show(Invoice $invoice): View
    {
        Gate::authorize('view', $invoice);

        $invoice->load(['voyage.vessel', 'billToPartner', 'items.tariff', 'payments.recorder', 'creator', 'approver']);
        $tariffs = ServiceTariff::where('is_active', true)->orderBy('service_name')->get();

        return view('pbm.invoices.show', compact('invoice', 'tariffs'));
    }

    public function storeItem(Request $request, Invoice $invoice): RedirectResponse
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

        return back()->with('success', 'Item tagihan ditambahkan dan total dihitung ulang.');
    }

    public function issue(Request $request, Invoice $invoice): RedirectResponse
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

        return back()->with('success', "Invoice resmi {$invoiceNumber} diterbitkan.");
    }

    public function storePayment(Request $request, Invoice $invoice): RedirectResponse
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

        return back()->with('success', 'Pembayaran invoice berhasil dicatat.');
    }
}
