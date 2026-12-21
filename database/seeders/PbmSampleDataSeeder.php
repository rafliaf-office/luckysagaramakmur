<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\BulkTallyLog;
use App\Models\CargoManifest;
use App\Models\CargoProfile;
use App\Models\CargoSpecification;
use App\Models\Delivery;
use App\Models\DeliveryOrder;
use App\Models\DocumentType;
use App\Models\EquipmentUsage;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Partner;
use App\Models\ServiceTariff;
use App\Models\StatementOfFact;
use App\Models\User;
use App\Models\Vessel;
use App\Models\Voyage;
use Illuminate\Database\Seeder;

class PbmSampleDataSeeder extends Seeder
{
    public function run(): void
    {
        if (Voyage::query()->exists()) {
            return;
        }

        $lbn3 = Vessel::where('vessel_name', 'KM. LBN 3')->firstOrFail();
        $bulkVessel = Vessel::where('vessel_name', 'MV. Ocean Bulk Glory')->firstOrFail();

        $agent = Partner::where('code', 'AGT-LBN')->firstOrFail();
        $univenus = Partner::where('code', 'CSG-UNIVENUS')->firstOrFail();
        $semen = Partner::where('code', 'CSG-SBB')->firstOrFail();
        $ppjk = Partner::where('code', 'TRN-PPJK')->firstOrFail();
        $maju = Partner::where('code', 'TRN-MAJU')->firstOrFail();

        $tissueProfile = CargoProfile::where('code', 'TISSUE_ROLL')->firstOrFail();
        $bulkProfile = CargoProfile::where('code', 'BULK_DRY')->firstOrFail();

        $tallyUser = User::where('email', 'tally@pbm.test')->first();
        $docUser = User::where('email', 'doc@pbm.test')->first();
        $secUser = User::where('email', 'security@pbm.test')->first();
        $finUser = User::where('email', 'finance@pbm.test')->first();

        // Voyage 1: KM. LBN 3 - Voyage 27 (Tissue Roll)
        $voyage1 = Voyage::create([
            'vessel_id' => $lbn3->id,
            'agent_id' => $agent->id,
            'voyage_number' => 'VOYAGE 27',
            'operation_type' => 'discharge',
            'berth_location' => 'Dermaga Jamrud Utara 04',
            'eta' => '2026-11-19 18:00:00',
            'ata' => '2026-11-19 20:15:00',
            'etd' => '2026-11-22 14:00:00',
            'commence_work_at' => '2026-11-20 07:30:00',
            'status' => 'working',
            'notes' => 'Bongkar kargo Tissue Roll Local tujuan PT. The Univenus.',
        ]);
        $voyage1->syncMandatoryDocuments();

        $docTypes = DocumentType::all()->keyBy('code');
        foreach (['PKK', 'PPKB', 'RKBM', 'BC11'] as $verifiedCode) {
            if (isset($docTypes[$verifiedCode])) {
                $voyage1->documents()
                    ->where('document_type_id', $docTypes[$verifiedCode]->id)
                    ->update([
                        'document_number' => $verifiedCode . '-2026-0027',
                        'issued_date' => '2026-11-18',
                        'expiry_date' => '2026-12-18',
                        'verification_status' => 'verified',
                        'verified_by' => $docUser?->id,
                        'verified_at' => now(),
                        'remarks' => 'Dokumen lengkap dan terverifikasi.',
                    ]);
            }
        }
        // Keep SPPB as uploaded so dashboard shows 4/5 Lengkap + 1 alert

        StatementOfFact::create([
            'voyage_id' => $voyage1->id,
            'event_time' => '2026-11-19 20:15:00',
            'event_category' => 'navigation',
            'description' => 'Kapal KM. LBN 3 tiba dan sandar aman di Dermaga Jamrud Utara 04.',
            'recorded_by' => $tallyUser?->id ?? 1,
        ]);
        StatementOfFact::create([
            'voyage_id' => $voyage1->id,
            'event_time' => '2026-11-20 07:30:00',
            'event_category' => 'operation',
            'description' => 'Mulai pembongkaran Palka 1 & 2 menggunakan crane kapal & forklift 5T.',
            'recorded_by' => $tallyUser?->id ?? 1,
        ]);

        $manifestTissue = CargoManifest::create([
            'voyage_id' => $voyage1->id,
            'cargo_profile_id' => $tissueProfile->id,
            'consignee_id' => $univenus->id,
            'bl_number' => 'BL-LBN27-TR01',
            'reference_numbers' => '64005148, 64006079, 64007120',
            'cargo_category' => 'TISSUE ROLL LOCAL',
            'commodity_name' => 'Tissue Roll Local',
            'manifest_qty' => 413,
            'unit_type' => 'SB',
            'manifest_secondary_qty' => 826,
            'secondary_unit_type' => 'ROLL',
            'manifest_weight_mt' => 540.000,
            'origin_port' => 'Perawang',
            'destination_port' => 'Tanjung Perak Surabaya',
        ]);

        $spec135 = CargoSpecification::create([
            'manifest_id' => $manifestTissue->id,
            'spec_label' => 'FC 13.5 GSM',
            'nomat_code' => '64005148',
        ]);
        $spec144 = CargoSpecification::create([
            'manifest_id' => $manifestTissue->id,
            'spec_label' => 'FC 14.4 GSM',
            'nomat_code' => '64006079',
        ]);

        $doTissue = DeliveryOrder::create([
            'manifest_id' => $manifestTissue->id,
            'do_number' => 'DO-UNV-2026-027',
            'transporter_id' => $ppjk->id,
            'allocated_qty' => 413,
            'allocated_weight_mt' => 540.000,
            'valid_until' => '2026-12-05',
            'destination_address' => 'Gudang PT. The Univenus, Mojosari',
            'status' => 'partial',
        ]);

        $d1 = Delivery::create([
            'delivery_order_id' => $doTissue->id,
            'trip_sequence' => 1,
            'qr_token' => (string) \Illuminate\Support\Str::uuid(),
            'work_date' => '2026-11-20',
            'shift_number' => '1',
            'transporter_id' => $ppjk->id,
            'sj_number' => 'SJ-261120-0001',
            'truck_plate' => 'L 8220 UD',
            'driver_name' => 'Suparman',
            'driver_phone' => '081330001101',
            'qty_delivered' => 6,
            'secondary_qty' => 12,
            'gross_weight_kg' => 14800,
            'tare_weight_kg' => 6200,
            'gate_in_at' => '2026-11-20 08:10:00',
            'gate_out_at' => '2026-11-20 09:05:00',
            'status' => 'delivered',
            'arrived_at' => '2026-11-20 11:20:00',
            'pod_receiver_name' => 'Kepala Gudang Mojosari',
            'security_out_by' => $secUser?->id,
        ]);
        $d1->specifications()->attach([$spec135->id]);

        $d2 = Delivery::create([
            'delivery_order_id' => $doTissue->id,
            'trip_sequence' => 2,
            'qr_token' => (string) \Illuminate\Support\Str::uuid(),
            'work_date' => '2026-11-20',
            'shift_number' => '1',
            'transporter_id' => $ppjk->id,
            'sj_number' => 'SJ-261120-0002',
            'truck_plate' => 'L 8324 UAA',
            'driver_name' => 'Herianto',
            'driver_phone' => '081330001102',
            'qty_delivered' => 6,
            'secondary_qty' => 10,
            'gross_weight_kg' => 14650,
            'tare_weight_kg' => 6150,
            'gate_in_at' => '2026-11-20 09:15:00',
            'gate_out_at' => '2026-11-20 10:12:00',
            'status' => 'in_transit',
            'security_out_by' => $secUser?->id,
        ]);
        $d2->specifications()->attach([$spec135->id, $spec144->id]);

        $forkliftTariff = ServiceTariff::where('service_code', 'EQP-FORKLIFT')->firstOrFail();
        $stvPkgTariff = ServiceTariff::where('service_code', 'STV-PKG')->firstOrFail();

        EquipmentUsage::create([
            'voyage_id' => $voyage1->id,
            'manifest_id' => $manifestTissue->id,
            'tariff_id' => $forkliftTariff->id,
            'equipment_name' => 'Forklift 5 Ton - Unit 02',
            'start_time' => '2026-11-20 08:00:00',
            'end_time' => '2026-11-20 16:00:00',
            'duration_qty' => 1,
            'operator_name' => 'Dedi Kurniawan',
            'is_billed' => true,
            'recorded_by' => $tallyUser?->id,
        ]);

        // Sample Proforma Invoice for Voyage 1
        $invoice1 = Invoice::create([
            'voyage_id' => $voyage1->id,
            'bill_to_partner_id' => $univenus->id,
            'proforma_number' => 'PRF-2026-0001',
            'issue_date' => '2026-11-21',
            'due_date' => '2026-12-05',
            'discount_amount' => 0,
            'ppn_rate' => 11.00,
            'status' => 'draft_proforma',
            'notes' => 'Proforma tagihan sementara bongkar Tissue Roll KM. LBN 3.',
            'created_by' => $finUser?->id,
        ]);

        InvoiceItem::create([
            'invoice_id' => $invoice1->id,
            'tariff_id' => $stvPkgTariff->id,
            'reference_type' => 'delivery',
            'reference_id' => $manifestTissue->id,
            'description' => 'Stevedoring Tissue Roll Local (12 SB)',
            'qty' => 12,
            'billing_unit' => 'unit',
            'unit_price' => $stvPkgTariff->unit_price,
            'is_taxable_ppn' => true,
        ]);

        InvoiceItem::create([
            'invoice_id' => $invoice1->id,
            'tariff_id' => $forkliftTariff->id,
            'reference_type' => 'equipment',
            'reference_id' => $voyage1->id,
            'description' => 'Sewa Forklift 5 Ton (1 Shift)',
            'qty' => 1,
            'billing_unit' => 'shift',
            'unit_price' => $forkliftTariff->unit_price,
            'is_taxable_ppn' => true,
        ]);
        $invoice1->recalculateTotals();

        // Voyage 2: Bulk Dry Cargo with Shrinkage Alert demonstration
        $voyage2 = Voyage::create([
            'vessel_id' => $bulkVessel->id,
            'agent_id' => $agent->id,
            'voyage_number' => 'VOYAGE 104B',
            'operation_type' => 'discharge',
            'berth_location' => 'Dermaga Nilam Timur 02',
            'eta' => '2026-11-21 06:00:00',
            'ata' => '2026-11-21 06:45:00',
            'etd' => '2026-11-25 18:00:00',
            'commence_work_at' => '2026-11-21 08:00:00',
            'status' => 'working',
            'notes' => 'Bongkar curah kering Clinker / Gypsum.',
        ]);
        $voyage2->syncMandatoryDocuments();

        $manifestBulk = CargoManifest::create([
            'voyage_id' => $voyage2->id,
            'cargo_profile_id' => $bulkProfile->id,
            'consignee_id' => $semen->id,
            'bl_number' => 'BL-OBG-104-CL01',
            'reference_numbers' => 'BL-OBG-104-CL01',
            'cargo_category' => 'DRY BULK',
            'commodity_name' => 'Clinker Curah',
            'manifest_qty' => 5000,
            'unit_type' => 'MT',
            'manifest_secondary_qty' => null,
            'secondary_unit_type' => null,
            'manifest_weight_mt' => 5000.000,
            'origin_port' => 'Tarahan',
            'destination_port' => 'Gresik / Surabaya',
        ]);

        CargoSpecification::create([
            'manifest_id' => $manifestBulk->id,
            'spec_label' => 'Clinker OPC Bulk',
            'nomat_code' => null,
        ]);

        BulkTallyLog::create([
            'manifest_id' => $manifestBulk->id,
            'work_date' => '2026-11-21',
            'shift_number' => '1',
            'hatch_number' => 'Palka 1',
            'equipment_used' => 'HMC + Grab 12m3',
            'weight_mt' => 2450.500,
            'measurement_method' => 'weighbridge',
            'tally_by' => $tallyUser?->id,
            'notes' => 'Penimbangan jembatan timbang dermaga shift 1.',
        ]);

        BulkTallyLog::create([
            'manifest_id' => $manifestBulk->id,
            'work_date' => '2026-11-21',
            'shift_number' => '2',
            'hatch_number' => 'Palka 2',
            'equipment_used' => 'HMC + Grab 12m3',
            'weight_mt' => 2510.200,
            'measurement_method' => 'weighbridge',
            'tally_by' => $tallyUser?->id,
            'notes' => 'Susut indikasi >0.5% dari B/L 5.000 MT -> verifikasi draft survey.',
        ]);

        DeliveryOrder::create([
            'manifest_id' => $manifestBulk->id,
            'do_number' => 'DO-SBN-2026-104',
            'transporter_id' => $maju->id,
            'allocated_qty' => 5000,
            'allocated_weight_mt' => 5000.000,
            'valid_until' => '2026-12-10',
            'destination_address' => 'Pabrik Gresik Plant 2',
            'status' => 'open',
        ]);
    }
}
