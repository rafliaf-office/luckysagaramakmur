import { useEffect, useState } from 'react';
import { Button, Card, Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import { useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import BrandLogo from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { formatNumber, formatQty, getTonnageUnit } from '../../utils/format';

const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatDateIndoLong(isoDate) {
  if (!isoDate) return '';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  const monthName = ID_MONTHS[Number(month) - 1] ?? month;
  return `${Number(day)} ${monthName} ${year}`;
}

function SuratJalanDocument({ sjNumber, tripSequence, sheet }) {
  return (
    <div className="surat-jalan-sheet rounded border">
      <div className="text-center mb-2">
        <h2 className="h6 fw-bold text-uppercase d-inline-block border-bottom border-dark border-2 pb-1 mb-0">
          SURAT JALAN / PENGANTAR
        </h2>
      </div>

      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
        <div className="d-flex align-items-center gap-2">
          <BrandLogo size="md" alt="Logo PBM LSM" />
          <div>
            <div className="fw-bold text-uppercase lh-sm" style={{ fontSize: '0.88rem' }}>
              PERUSAHAAN BONGKAR MUAT
            </div>
            <div className="fw-bold text-uppercase lh-sm" style={{ fontSize: '0.88rem' }}>
              PT LUCKY SAGARA MAKMUR
            </div>
          </div>
        </div>
        <div className="text-end" style={{ fontSize: '0.75rem' }}>
          <div className="fw-bold">
            Trip #{tripSequence} &middot; {sjNumber}
          </div>
          <div className="d-flex align-items-end gap-1 mt-1">
            <span>Surabaya,</span>
            <span className="surat-jalan-dotted d-inline-block text-start px-1" style={{ minWidth: '140px' }}>
              {sheet.cityDate}
            </span>
          </div>
        </div>
      </div>

      <Row className="g-2 mb-2">
        <Col xs={7}>
          <div className="d-flex align-items-end gap-1 mb-1">
            <span style={{ minWidth: '115px' }}>Kendaraan No. Polisi</span>
            <span>:</span>
            <span className="surat-jalan-dotted flex-grow-1 fw-semibold px-1">{sheet.truckPlate}</span>
          </div>
          <div className="d-flex align-items-end gap-1 mb-1">
            <span style={{ minWidth: '115px' }}>Dari / ke Gudang *)</span>
            <span>:</span>
            <span className="surat-jalan-dotted flex-grow-1 px-1">{sheet.gudang}</span>
          </div>
          <div className="d-flex align-items-end gap-1">
            <span style={{ minWidth: '115px' }}>Dari / ke Kapal *)</span>
            <span>:</span>
            <span className="surat-jalan-dotted flex-grow-1 px-1">{sheet.kapal}</span>
          </div>
        </Col>
        <Col xs={5}>
          <div className="d-flex align-items-end gap-1 mb-1">
            <span style={{ minWidth: '46px' }}>Kepada</span>
            <span className="surat-jalan-dotted flex-grow-1 fw-semibold px-1">{sheet.kepadaLine1}</span>
          </div>
          <div className="d-flex align-items-end gap-1 mb-1">
            <span style={{ minWidth: '46px' }} />
            <span className="surat-jalan-dotted flex-grow-1 px-1">{sheet.kepadaLine2}</span>
          </div>
          <div className="d-flex align-items-end gap-1">
            <span style={{ minWidth: '18px' }}>di</span>
            <span className="surat-jalan-dotted flex-grow-1 px-1">{sheet.lokasi}</span>
          </div>
        </Col>
      </Row>

      <div className="mb-1">
        <table className="surat-jalan-table">
          <thead>
            <tr>
              <th style={{ width: '13%' }}>MEREK</th>
              <th style={{ width: '21%' }}>
                JUMLAH BARANG
                <br />( COLLI / UNITS )
              </th>
              <th style={{ width: '20%' }}>
                BERAT BARANG
                <br />( TON / M3 / KG )
              </th>
              <th style={{ width: '20%' }}>JENIS BARANG</th>
              <th style={{ width: '26%' }}>KETERANGAN</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="text-center">{sheet.merek}</td>
              <td className="text-center fw-semibold">{sheet.jumlahBarang}</td>
              <td className="text-center">{sheet.beratBarang}</td>
              <td>{sheet.jenisBarang}</td>
              <td>{sheet.keterangan}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mb-2" style={{ fontSize: '0.76rem' }}>
        Barang - barang tersebut diatas harap diterima dengan baik.
      </p>

      <Row className="text-center mb-3" style={{ fontSize: '0.76rem' }}>
        <Col xs={4}>
          <div className="fw-bold mb-4 pb-2">Penerima,</div>
          <div>( {sheet.penerima || 'Nama Terang'} )</div>
        </Col>
        <Col xs={4}>
          <div className="fw-bold mb-4 pb-2">Pembawa,</div>
          <div>( {sheet.pembawa || 'Nama Terang'} )</div>
        </Col>
        <Col xs={4}>
          <div className="fw-bold mb-4 pb-2">Pengirim,</div>
          <div>( {sheet.pengirim || 'Nama Terang'} )</div>
        </Col>
      </Row>

      <div className="border-top border-dark border-2 pt-1" style={{ fontSize: '0.7rem', lineHeight: 1.35 }}>
        <div className="fw-bold">Perhatian!</div>
        <div>1. Untuk memudahkan pemeriksaan agar diisi menurut keadaan yang sebenarnya</div>
        <div>2. Berat barang supaya ditulis dengan teliti dan jelas dalam Ton</div>
        <div>*) Coret yang tidak perlu</div>
      </div>
    </div>
  );
}

export default function SuratJalanPage() {
  const { id, vesselId: paramVesselId, voyageId: paramVoyageId, manifestId: paramManifestId } = useParams();
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  const [sheet, setSheet] = useState({
    cityDate: '',
    kepadaLine1: '',
    kepadaLine2: '',
    truckPlate: '',
    gudang: '',
    kapal: '',
    lokasi: '',
    merek: '',
    jumlahBarang: '',
    beratBarang: '',
    jenisBarang: '',
    keterangan: '',
    penerima: '',
    pembawa: '',
    pengirim: '',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/deliveries/${id}`)
      .then((res) => {
        if (!active) return;
        const d = res.data?.data ?? null;
        setData(d);

        const delivery = d?.delivery;
        const manifest = d?.manifest;
        const voyage = d?.voyage;
        const profile = manifest?.cargo_profile;
        const isBulk = profile?.handling_mode === 'bulk';
        const primaryUnit = manifest?.unit_type || profile?.default_primary_unit || 'UNIT';
        const secondaryUnit = manifest?.secondary_unit_type || profile?.default_secondary_unit || '';

        const qtyParts = [];
        if (delivery?.qty_delivered !== undefined && delivery?.qty_delivered !== null) {
          qtyParts.push(`${formatQty(delivery.qty_delivered, isBulk ? 3 : 2)} ${primaryUnit}`);
        }
        if (delivery?.secondary_qty !== undefined && delivery?.secondary_qty !== null) {
          qtyParts.push(`${formatQty(delivery.secondary_qty, 2)} ${secondaryUnit}`);
        }

        const weightUnit = getTonnageUnit(profile) === 'ADMT' ? 'ADMT' : 'TON';
        const weightText =
          Number(delivery?.net_weight_kg || 0) > 0
            ? `${formatNumber(Number(delivery.net_weight_kg) / 1000, 3)} ${weightUnit} (${formatNumber(delivery.net_weight_kg)} Kg)`
            : '';

        const specsText = (delivery?.specifications ?? []).join(', ');
        const jenisText = [manifest?.commodity_name, specsText].filter(Boolean).join(' - ');
        const ketParts = [
          delivery?.sj_number ? `SJ: ${delivery.sj_number}` : '',
          delivery?.do_number ? `DO: ${delivery.do_number}` : '',
          delivery?.transporter_name ? `Vendor: ${delivery.transporter_name}` : '',
        ].filter(Boolean);

        setSheet({
          cityDate: formatDateIndoLong(delivery?.work_date),
          kepadaLine1: manifest?.consignee_name || '',
          kepadaLine2: manifest?.consignee_address || manifest?.destination_port || '',
          truckPlate: delivery?.truck_plate || '',
          gudang: manifest?.destination_port || '',
          kapal: voyage?.vessel_name
            ? `${voyage.vessel_name}${voyage.voyage_number ? ` (Voyage ${voyage.voyage_number})` : ''}`
            : '',
          lokasi: voyage?.terminal_name || voyage?.berth_location || '',
          merek: manifest?.reference_numbers || specsText || '',
          jumlahBarang: qtyParts.join(' / '),
          beratBarang: weightText,
          jenisBarang: jenisText,
          keterangan: ketParts.join(' | '),
          penerima: delivery?.pod_receiver_name || '',
          pembawa: delivery?.driver_name || '',
          pengirim: user?.name || '',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user?.name]);

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!data?.delivery) {
    return (
      <div className="py-4">
        <BackButton fallbackTo="/vessels" fallbackLabel="Kembali" />
      </div>
    );
  }

  const fallbackPath =
    paramVesselId && paramVoyageId && paramManifestId
      ? `/vessels/${paramVesselId}/voyages/${paramVoyageId}/manifests/${paramManifestId}`
      : data.manifest?.id
        ? `/manifests/${data.manifest.id}`
        : '/vessels';

  return (
    <>
      <style>{`@media print { @page { size: A5 landscape; margin: 8mm; } }`}</style>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 d-print-none">
        <BackButton fallbackTo={fallbackPath} fallbackLabel="Kembali ke Detail Manifest" />
        <div className="d-flex flex-wrap gap-2">
          <Button type="button" variant="outline-info" size="sm" onClick={() => setShowPreview(true)}>
            <i className="bi bi-eye me-1" aria-hidden="true" />
            Preview Surat Jalan
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={() => window.print()}>
            <i className="bi bi-printer me-1" aria-hidden="true" />
            Cetak Surat Jalan (A5)
          </Button>
        </div>
      </div>

      <Card className="border-0 shadow-sm mb-4 d-print-none">
        <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h2 className="h6 fw-semibold mb-0">Editor Form Surat Jalan</h2>
            <small className="text-body-secondary">
              {data.delivery.sj_number} &middot; Ritase #{data.delivery.trip_sequence}
            </small>
          </div>
          <Button type="button" variant="outline-info" size="sm" onClick={() => setShowPreview(true)}>
            <i className="bi bi-eye me-1" aria-hidden="true" />
            Lihat Preview (A5)
          </Button>
        </Card.Header>
        <Card.Body className="p-4">
          <Row className="g-3">
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Tanggal (Surabaya, ...)</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.cityDate}
                onChange={(e) => setSheet({ ...sheet, cityDate: e.target.value })}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Kepada (Baris 1)</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.kepadaLine1}
                onChange={(e) => setSheet({ ...sheet, kepadaLine1: e.target.value })}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Kepada / Alamat (Baris 2)</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.kepadaLine2}
                onChange={(e) => setSheet({ ...sheet, kepadaLine2: e.target.value })}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Kendaraan No. Polisi</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.truckPlate}
                onChange={(e) => setSheet({ ...sheet, truckPlate: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Dari / ke Gudang</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.gudang}
                onChange={(e) => setSheet({ ...sheet, gudang: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Dari / ke Kapal</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.kapal}
                onChange={(e) => setSheet({ ...sheet, kapal: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">di (Lokasi / Terminal)</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.lokasi}
                onChange={(e) => setSheet({ ...sheet, lokasi: e.target.value })}
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small fw-medium mb-1">Merek</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.merek}
                onChange={(e) => setSheet({ ...sheet, merek: e.target.value })}
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small fw-medium mb-1">Jumlah Barang</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.jumlahBarang}
                onChange={(e) => setSheet({ ...sheet, jumlahBarang: e.target.value })}
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small fw-medium mb-1">Berat Barang</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Ton / M3 / Kg"
                value={sheet.beratBarang}
                onChange={(e) => setSheet({ ...sheet, beratBarang: e.target.value })}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Jenis Barang</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.jenisBarang}
                onChange={(e) => setSheet({ ...sheet, jenisBarang: e.target.value })}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Keterangan</Form.Label>
              <Form.Control
                size="sm"
                value={sheet.keterangan}
                onChange={(e) => setSheet({ ...sheet, keterangan: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Nama Terang Penerima</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Kosongkan untuk ( Nama Terang )"
                value={sheet.penerima}
                onChange={(e) => setSheet({ ...sheet, penerima: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Nama Terang Pembawa</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Kosongkan untuk ( Nama Terang )"
                value={sheet.pembawa}
                onChange={(e) => setSheet({ ...sheet, pembawa: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Nama Terang Pengirim</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Kosongkan untuk ( Nama Terang )"
                value={sheet.pengirim}
                onChange={(e) => setSheet({ ...sheet, pengirim: e.target.value })}
              />
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Modal
        show={showPreview}
        onHide={() => setShowPreview(false)}
        size="xl"
        centered
        animation
        className="d-print-none"
      >
        <Modal.Header closeButton>
          <Modal.Title className="h6 fw-semibold">
            Preview Surat Jalan (Ukuran A5 Landscape) &mdash; {data.delivery.sj_number}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-body-tertiary overflow-auto py-4">
          <SuratJalanDocument
            sjNumber={data.delivery.sj_number}
            tripSequence={data.delivery.trip_sequence}
            sheet={sheet}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="outline-secondary" onClick={() => setShowPreview(false)}>
            Tutup
          </Button>
          <Button type="button" variant="primary" onClick={() => window.print()}>
            <i className="bi bi-printer me-1" aria-hidden="true" />
            Cetak Surat Jalan (A5)
          </Button>
        </Modal.Footer>
      </Modal>

      <div className="d-none d-print-block">
        <SuratJalanDocument
          sjNumber={data.delivery.sj_number}
          tripSequence={data.delivery.trip_sequence}
          sheet={sheet}
        />
      </div>
    </>
  );
}
