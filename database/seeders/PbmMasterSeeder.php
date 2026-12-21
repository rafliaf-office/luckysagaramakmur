<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\CargoProfile;
use App\Models\DocumentType;
use App\Models\Partner;
use App\Models\ServiceTariff;
use App\Models\Vessel;
use Illuminate\Database\Seeder;

class PbmMasterSeeder extends Seeder
{
    public function run(): void
    {
        $docTypes = [
            ['code' => 'PKK', 'name' => 'Pemberitahuan Kedatangan Kapal (PKK)', 'category' => 'kepelabuhanan', 'is_mandatory' => true],
            ['code' => 'PPKB', 'name' => 'Permintaan Pelayanan Kapal dan Barang (PPKB)', 'category' => 'kepelabuhanan', 'is_mandatory' => true],
            ['code' => 'RKBM', 'name' => 'Rencana Kegiatan Bongkar Muat (RKBM)', 'category' => 'operasional', 'is_mandatory' => true],
            ['code' => 'BC11', 'name' => 'Inward / Outward Manifest Bea Cukai (BC 1.1)', 'category' => 'bea_cukai', 'is_mandatory' => true],
            ['code' => 'SPPB', 'name' => 'Surat Persetujuan Pengeluaran Barang (SPPB)', 'category' => 'bea_cukai', 'is_mandatory' => true],
            ['code' => 'MANIFEST', 'name' => 'Cargo Manifest & Bill of Lading', 'category' => 'muatan', 'is_mandatory' => false],
            ['code' => 'SOF', 'name' => 'Statement of Facts (SOF)', 'category' => 'operasional', 'is_mandatory' => false],
        ];

        foreach ($docTypes as $doc) {
            DocumentType::updateOrCreate(['code' => $doc['code']], $doc);
        }

        $profiles = [
            [
                'code' => 'TISSUE_ROLL',
                'name' => 'Tissue Roll (Jumbo Reel)',
                'handling_mode' => 'packaged_default',
                'default_primary_unit' => 'SB',
                'use_secondary_unit' => true,
                'default_secondary_unit' => 'ROLL',
                'require_weighbridge' => false,
                'spec_label' => 'GSM',
                'ref_label' => 'NOMAT',
                'is_active' => true,
            ],
            [
                'code' => 'PULP',
                'name' => 'Pulp Unitized',
                'handling_mode' => 'packaged_default',
                'default_primary_unit' => 'UNIT',
                'use_secondary_unit' => true,
                'default_secondary_unit' => 'BALE',
                'require_weighbridge' => false,
                'spec_label' => 'Grade Pulp',
                'ref_label' => 'LOT / B/L',
                'is_active' => true,
            ],
            [
                'code' => 'JUMBO_BAG',
                'name' => 'Jumbo Bag (FIBC)',
                'handling_mode' => 'packaged_default',
                'default_primary_unit' => 'JUMBO BAG',
                'use_secondary_unit' => false,
                'default_secondary_unit' => null,
                'require_weighbridge' => false,
                'spec_label' => 'Komoditas',
                'ref_label' => 'B/L',
                'is_active' => true,
            ],
            [
                'code' => 'IN_BAG',
                'name' => 'In Bag / Karung',
                'handling_mode' => 'packaged_default',
                'default_primary_unit' => 'SAK',
                'use_secondary_unit' => true,
                'default_secondary_unit' => 'SLING',
                'require_weighbridge' => true,
                'spec_label' => 'Ukuran Karung',
                'ref_label' => 'B/L',
                'is_active' => true,
            ],
            [
                'code' => 'BULK_DRY',
                'name' => 'Curah Kering (Dry Bulk)',
                'handling_mode' => 'bulk',
                'default_primary_unit' => 'MT',
                'use_secondary_unit' => false,
                'default_secondary_unit' => null,
                'require_weighbridge' => true,
                'spec_label' => 'Komoditas',
                'ref_label' => 'B/L',
                'is_active' => true,
            ],
        ];

        foreach ($profiles as $profile) {
            CargoProfile::updateOrCreate(['code' => $profile['code']], $profile);
        }

        $partners = [
            [
                'code' => 'AGT-LBN',
                'name' => 'PT. Lintas Bahari Nusantara',
                'partner_type' => 'agent',
                'npwp' => '01.234.567.8-601.000',
                'address' => 'Jl. Perak Timur No. 142, Surabaya',
                'pic_name' => 'Hendra Wijaya',
                'pic_phone' => '081234560001',
            ],
            [
                'code' => 'CSG-UNIVENUS',
                'name' => 'PT. THE UNIVENUS',
                'partner_type' => 'consignee',
                'npwp' => '01.876.543.2-411.000',
                'address' => 'Kawasan Industri Mojosari, Mojokerto',
                'pic_name' => 'Dewi Kartika',
                'pic_phone' => '081234560002',
            ],
            [
                'code' => 'CSG-SBB',
                'name' => 'PT. Semen Bangun Nusantara',
                'partner_type' => 'consignee',
                'npwp' => '02.445.112.9-615.000',
                'address' => 'Jl. Raya Gresik Km 18, Gresik',
                'pic_name' => 'Bagus Santoso',
                'pic_phone' => '081234560003',
            ],
            [
                'code' => 'TRN-PPJK',
                'name' => 'PPJK Logistik Mandiri',
                'partner_type' => 'transporter',
                'npwp' => '03.112.889.4-609.000',
                'address' => 'Jl. Kalianak Barat No. 55, Surabaya',
                'pic_name' => 'Slamet Riyadi',
                'pic_phone' => '081234560004',
            ],
            [
                'code' => 'TRN-MAJU',
                'name' => 'PT. Maju Jaya Trans',
                'partner_type' => 'transporter',
                'npwp' => '03.998.221.1-604.000',
                'address' => 'Jl. Margomulyo Indah Blok B-12, Surabaya',
                'pic_name' => 'Agus Setiawan',
                'pic_phone' => '081234560005',
            ],
        ];

        foreach ($partners as $partner) {
            Partner::updateOrCreate(['code' => $partner['code']], $partner);
        }

        $vessels = [
            [
                'imo_number' => '9345671',
                'vessel_name' => 'KM. LBN 3',
                'call_sign' => 'YB4412',
                'flag' => 'Indonesia',
                'vessel_type' => 'General Cargo',
                'gross_tonnage' => 4250.00,
                'dwt' => 6100.00,
            ],
            [
                'imo_number' => '9521890',
                'vessel_name' => 'MV. Ocean Bulk Glory',
                'call_sign' => '3EQR9',
                'flag' => 'Panama',
                'vessel_type' => 'Bulk Carrier',
                'gross_tonnage' => 18500.00,
                'dwt' => 28400.00,
            ],
        ];

        foreach ($vessels as $vessel) {
            Vessel::updateOrCreate(['imo_number' => $vessel['imo_number']], $vessel);
        }

        $tariffs = [
            [
                'partner_id' => null,
                'contract_number' => 'TARIF-UMUM-2026',
                'service_code' => 'STV-PKG',
                'service_name' => 'Jasa Stevedoring Kargo Kemasan (SB / Unit)',
                'cargo_category' => 'Tissue Roll / Pulp',
                'billing_unit' => 'unit',
                'unit_price' => 45000.00,
                'is_taxable_ppn' => true,
                'pph23_rate' => 2.00,
                'effective_from' => '2026-01-01',
                'is_active' => true,
            ],
            [
                'partner_id' => null,
                'contract_number' => 'TARIF-UMUM-2026',
                'service_code' => 'STV-BLK',
                'service_name' => 'Jasa Bongkar Muat Curah Kering (MT)',
                'cargo_category' => 'Dry Bulk',
                'billing_unit' => 'mt',
                'unit_price' => 38500.00,
                'is_taxable_ppn' => true,
                'pph23_rate' => 2.00,
                'effective_from' => '2026-01-01',
                'is_active' => true,
            ],
            [
                'partner_id' => null,
                'contract_number' => 'TARIF-UMUM-2026',
                'service_code' => 'TRK-LOCAL',
                'service_name' => 'Angkutan Trucking Pelabuhan ke Gudang',
                'cargo_category' => 'All Cargo',
                'billing_unit' => 'trip',
                'unit_price' => 850000.00,
                'is_taxable_ppn' => true,
                'pph23_rate' => 2.00,
                'effective_from' => '2026-01-01',
                'is_active' => true,
            ],
            [
                'partner_id' => null,
                'contract_number' => 'TARIF-UMUM-2026',
                'service_code' => 'EQP-FORKLIFT',
                'service_name' => 'Sewa Forklift 5 Ton (Per Shift)',
                'cargo_category' => 'Equipment',
                'billing_unit' => 'shift',
                'unit_price' => 1750000.00,
                'is_taxable_ppn' => true,
                'pph23_rate' => 2.00,
                'effective_from' => '2026-01-01',
                'is_active' => true,
            ],
            [
                'partner_id' => null,
                'contract_number' => 'TARIF-UMUM-2026',
                'service_code' => 'EQP-CRANE',
                'service_name' => 'Sewa Harbour Mobile Crane / Grab (Per Jam)',
                'cargo_category' => 'Equipment',
                'billing_unit' => 'hour',
                'unit_price' => 2400000.00,
                'is_taxable_ppn' => true,
                'pph23_rate' => 2.00,
                'effective_from' => '2026-01-01',
                'is_active' => true,
            ],
        ];

        foreach ($tariffs as $tariff) {
            ServiceTariff::updateOrCreate(['service_code' => $tariff['service_code']], $tariff);
        }
    }
}
