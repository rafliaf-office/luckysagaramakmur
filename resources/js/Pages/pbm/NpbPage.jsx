import { useEffect, useState } from 'react';
import { Button, Card, Col, Form, Modal, Row, Spinner } from 'react-bootstrap';
import { useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import BrandLogo from '../../components/BrandLogo';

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

function formatDateTimeIndo(isoDateTime) {
  if (!isoDateTime) return '';
  const [datePart, timePart] = String(isoDateTime).split('T');
  const dateText = formatDateIndoLong(datePart);
  if (!timePart) return dateText;
  const [hh, mm] = timePart.split(':');
  return `${dateText}, ${hh}:${mm}:00`;
}

function createEmptyRollRows() {
  return Array.from({ length: 24 }, (_, idx) => ({
    no: idx + 1,
    nomat: '',
    idRoll: '',
    qty: '',
  }));
}

function NpbDocument({ npb, materialRows, rollRows }) {
  const leftRolls = rollRows.slice(0, 12);
  const rightRolls = rollRows.slice(12, 24);

  const sumQty = (rows) =>
    rows.reduce((acc, r) => {
      const val = Number(r.qty);
      return acc + (Number.isFinite(val) ? val : 0);
    }, 0);

  const leftTotal = sumQty(leftRolls);
  const rightTotal = sumQty(rightRolls);

  return (
    <div className="npb-sheet rounded border">
      <div className="text-end fw-bold mb-1" style={{ fontSize: '1.15rem', color: '#1d4ed8' }}>
        {npb.deliveryNo}
      </div>

      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
        <div className="d-flex align-items-center gap-2">
          <BrandLogo size="md" alt="Logo Perusahaan" />
          <div className="fw-bold text-uppercase lh-sm" style={{ fontSize: '0.88rem' }}>
            <div>{npb.companyName}</div>
            <div style={{ fontSize: '0.78rem', letterSpacing: '0.08em' }}>{npb.companyCity}</div>
          </div>
        </div>
        <div className="text-start" style={{ minWidth: '120px', fontSize: '0.78rem' }}>
          <div className="fw-semibold">{npb.docCode}</div>
          <div>{npb.docRev}</div>
        </div>
      </div>

      <div className="text-center my-2">
        <h2 className="h6 fw-bold text-uppercase mb-0" style={{ letterSpacing: '0.03em' }}>
          NOTA PENERIMAAN BARANG
        </h2>
      </div>

      <div className="mb-2" style={{ fontSize: '0.75rem' }}>
        <div className="fw-semibold">Produced By :</div>
        <div className="fw-bold text-uppercase" style={{ whiteSpace: 'pre-line' }}>
          {npb.producedBy}
        </div>
      </div>

      <div className="border-top border-bottom border-dark py-1 mb-1" style={{ fontSize: '0.74rem' }}>
        <Row className="g-2">
          <Col xs={6}>
            <div className="d-flex">
              <span style={{ width: '115px' }}>Means of Trans</span>
              <span className="me-2">:</span>
              <span>{npb.meansOfTrans}</span>
            </div>
            <div className="d-flex">
              <span style={{ width: '115px' }}>Means of Trans No.</span>
              <span className="me-2">:</span>
              <span>{npb.meansOfTransNo}</span>
            </div>
            <div className="d-flex">
              <span style={{ width: '115px' }}>Driver</span>
              <span className="me-2">:</span>
              <span>{npb.driver}</span>
            </div>
            <div className="d-flex">
              <span style={{ width: '115px' }}>Carrier</span>
              <span className="me-2">:</span>
              <span>{npb.carrier}</span>
            </div>
            <div className="d-flex">
              <span style={{ width: '115px' }}>Shift</span>
              <span className="me-2">:</span>
              <span>{npb.shift}</span>
            </div>
          </Col>
          <Col xs={6}>
            <div className="d-flex">
              <span style={{ width: '110px' }}>Delivery No</span>
              <span className="me-2">:</span>
              <span>{npb.deliveryNo}</span>
            </div>
            <div className="d-flex">
              <span style={{ width: '110px' }}>ETD</span>
              <span className="me-2">:</span>
              <span>{npb.etd}</span>
            </div>
            <div className="d-flex">
              <span style={{ width: '110px' }}>ETA</span>
              <span className="me-2">:</span>
              <span>{npb.eta}</span>
            </div>
            <div className="d-flex">
              <span style={{ width: '110px' }}>Realization</span>
              <span className="me-2">:</span>
              <span>{npb.realization}</span>
            </div>
            <div className="d-flex">
              <span style={{ width: '110px' }}>PEFC/NON PEFC</span>
              <span className="me-2">:</span>
              <span>{npb.pefcStatus}</span>
            </div>
          </Col>
        </Row>
      </div>

      <table className="w-100 mb-1" style={{ borderCollapse: 'collapse', fontSize: '0.73rem' }}>
        <thead>
          <tr className="border-bottom border-dark">
            <th className="py-1 text-start fw-semibold" style={{ width: '6%' }}>
              No.
            </th>
            <th className="py-1 text-start fw-semibold" style={{ width: '24%' }}>
              Material No
            </th>
            <th className="py-1 text-center fw-semibold" style={{ width: '48%' }}>
              Material Description
            </th>
            <th className="py-1 text-end fw-semibold" style={{ width: '22%' }}>
              Delivery Qty
            </th>
          </tr>
        </thead>
        <tbody>
          <tr className="fw-bold">
            <td />
            <td className="py-1">SC NO.</td>
            <td className="py-1 text-center">PO NO.</td>
            <td className="py-1 d-flex justify-content-between">
              <span>PEFC NO.</span>
              <span>{npb.pefcCode}</span>
            </td>
          </tr>
          {materialRows.map((row, idx) => (
            <tr key={idx}>
              <td className="py-1">{idx + 1}</td>
              <td className="py-1">{row.materialNo}</td>
              <td className="py-1 text-center">{row.description}</td>
              <td className="py-1 d-flex justify-content-between">
                <span>{row.qtyLeft}</span>
                <span>{row.qtyRight}</span>
              </td>
            </tr>
          ))}
          <tr className="border-top border-bottom border-dark fw-bold">
            <td className="py-1" colSpan={3}>
              TOTAL
            </td>
            <td className="py-1 text-end">{npb.materialTotal}</td>
          </tr>
        </tbody>
      </table>

      <div className="mb-1" style={{ fontSize: '0.72rem' }}>
        {npb.remarks || 'Remarks'}
      </div>

      <Row className="g-3 mb-2">
        <Col xs={6}>
          <table className="npb-roll-table">
            <thead>
              <tr>
                <th style={{ width: '12%' }}>No</th>
                <th style={{ width: '28%' }}>Nomat</th>
                <th style={{ width: '45%' }}>ID Roll</th>
                <th style={{ width: '15%' }}>QTY</th>
              </tr>
            </thead>
            <tbody>
              {leftRolls.map((r) => (
                <tr key={r.no}>
                  <td className="text-center">{r.no}</td>
                  <td className="text-center">{r.nomat}</td>
                  <td>{r.idRoll}</td>
                  <td className="text-center">{r.qty}</td>
                </tr>
              ))}
              <tr className="fw-bold">
                <td colSpan={3} className="text-center">
                  TOTAL
                </td>
                <td className="text-center">{leftTotal > 0 ? leftTotal : ''}</td>
              </tr>
            </tbody>
          </table>
        </Col>
        <Col xs={6}>
          <table className="npb-roll-table">
            <thead>
              <tr>
                <th style={{ width: '12%' }}>No</th>
                <th style={{ width: '28%' }}>Nomat</th>
                <th style={{ width: '45%' }}>ID Roll</th>
                <th style={{ width: '15%' }}>QTY</th>
              </tr>
            </thead>
            <tbody>
              {rightRolls.map((r) => (
                <tr key={r.no}>
                  <td className="text-center">{r.no}</td>
                  <td className="text-center">{r.nomat}</td>
                  <td>{r.idRoll}</td>
                  <td className="text-center">{r.qty}</td>
                </tr>
              ))}
              <tr className="fw-bold">
                <td colSpan={3} className="text-center">
                  TOTAL
                </td>
                <td className="text-center">{rightTotal > 0 ? rightTotal : ''}</td>
              </tr>
            </tbody>
          </table>
        </Col>
      </Row>

      <div
        className="d-flex justify-content-between fst-italic fw-bold mb-2"
        style={{ fontSize: '0.7rem', color: '#dc2626' }}
      >
        <span>DATA BY TEAM WH</span>
        <span>WH</span>
      </div>

      <div className="mb-2" style={{ fontSize: '0.74rem' }}>
        Surabaya, {npb.signDate}
      </div>

      <Row className="text-center" style={{ fontSize: '0.74rem' }}>
        <Col xs={4}>
          <div className="mb-5 pb-2">Received By</div>
          <div className="border-top border-dark mx-4 pt-1">{npb.receivedBy}</div>
        </Col>
        <Col xs={4}>
          <div className="mb-5 pb-2">Checked By</div>
          <div className="border-top border-dark mx-4 pt-1">{npb.checkedBy}</div>
        </Col>
        <Col xs={4}>
          <div className="mb-5 pb-2">Security</div>
          <div className="border-top border-dark mx-4 pt-1">{npb.securityBy}</div>
        </Col>
      </Row>
    </div>
  );
}

export default function NpbPage() {
  const { id, vesselId: paramVesselId, voyageId: paramVoyageId, manifestId: paramManifestId } = useParams();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  const [npb, setNpb] = useState({
    companyName: 'PT. THE UNIVENUS',
    companyCity: 'SURABAYA',
    docCode: 'RM/FM/09',
    docRev: 'Rev.01',
    producedBy: 'OKI PULP & PAPER MILLS\nPALEMBANG-INDONESIA',
    meansOfTrans: 'TRAILER',
    meansOfTransNo: '',
    driver: '',
    carrier: '',
    shift: '',
    deliveryNo: '',
    etd: '',
    eta: '',
    realization: '',
    pefcStatus: '100%',
    pefcCode: 'TRID-PEFC-COC-2507',
    materialTotal: '',
    remarks: 'Remarks',
    signDate: '',
    receivedBy: '',
    checkedBy: '',
    securityBy: '',
  });

  const [materialRows, setMaterialRows] = useState([
    { materialNo: '', description: '-', qtyLeft: '', qtyRight: '' },
    { materialNo: '', description: '-', qtyLeft: '', qtyRight: '' },
    { materialNo: '', description: '', qtyLeft: '', qtyRight: '' },
    { materialNo: '', description: '', qtyLeft: '', qtyRight: '' },
  ]);

  const [rollRows, setRollRows] = useState(createEmptyRollRows);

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
        const specs = manifest?.specifications ?? [];
        const selectedSpecs = delivery?.specifications ?? [];

        const initialMaterials = [0, 1, 2, 3].map((idx) => {
          const specLabel = selectedSpecs[idx] || '';
          const matchedSpec = specs.find((s) => s.spec_label === specLabel);
          const gsmMatch = specLabel.match(/(\d+(?:\.\d+)?)\s*GSM/i);
          return {
            materialNo: idx === 0 ? manifest?.bl_number || '' : '',
            description: specLabel ? '-' : '',
            qtyLeft: matchedSpec?.nomat_code || '',
            qtyRight: gsmMatch ? gsmMatch[1] : specLabel,
          };
        });

        const nomats = String(manifest?.reference_numbers || '')
          .split(/[,\s]+/)
          .map((s) => s.trim())
          .filter(Boolean);

        setNpb((prev) => ({
          ...prev,
          companyName: manifest?.consignee_name || prev.companyName,
          meansOfTransNo: delivery?.truck_plate || '',
          driver: delivery?.driver_name || '',
          carrier: delivery?.transporter_name || '',
          shift: String(delivery?.shift_number || ''),
          deliveryNo: String(delivery?.trip_sequence || ''),
          etd: formatDateTimeIndo(voyage?.etd),
          eta: formatDateTimeIndo(voyage?.eta),
          realization: voyage?.vessel_name
            ? `${voyage.vessel_name}${voyage.voyage_number ? ` V${voyage.voyage_number}` : ''}`
            : '',
          signDate: formatDateIndoLong(delivery?.work_date),
          receivedBy: delivery?.pod_receiver_name || '',
        }));

        setMaterialRows(initialMaterials);

        const totalRollCount = Math.min(24, Math.max(0, Math.round(Number(delivery?.secondary_qty || 0))));
        if (totalRollCount > 0 || nomats[0]) {
          setRollRows((prev) =>
            prev.map((r, idx) => ({
              ...r,
              nomat: idx < totalRollCount ? nomats[0] || '' : '',
              qty: idx < totalRollCount ? '1' : '',
            })),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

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

  const updateMaterialRow = (index, field, value) => {
    setMaterialRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)));
  };

  const updateRollRow = (index, field, value) => {
    setRollRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)));
  };

  return (
    <>
      <style>{`@media print { @page { size: A4 portrait; margin: 10mm; } }`}</style>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 d-print-none">
        <BackButton fallbackTo={fallbackPath} fallbackLabel="Kembali ke Detail Manifest" />
        <div className="d-flex flex-wrap gap-2">
          <Button type="button" variant="outline-info" size="sm" onClick={() => setShowPreview(true)}>
            <i className="bi bi-eye me-1" aria-hidden="true" />
            Preview NPB
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={() => window.print()}>
            <i className="bi bi-printer me-1" aria-hidden="true" />
            Cetak NPB (A4)
          </Button>
        </div>
      </div>

      <Card className="border-0 shadow-sm mb-4 d-print-none">
        <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h2 className="h6 fw-semibold mb-0">Editor Nota Penerimaan Barang (NPB)</h2>
            <small className="text-body-secondary">
              Delivery No #{data.delivery.trip_sequence} &middot; {data.delivery.sj_number}
            </small>
          </div>
          <Button type="button" variant="outline-info" size="sm" onClick={() => setShowPreview(true)}>
            <i className="bi bi-eye me-1" aria-hidden="true" />
            Lihat Preview NPB
          </Button>
        </Card.Header>
        <Card.Body className="p-4">
          <Row className="g-3 mb-4">
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Perusahaan (Kop)</Form.Label>
              <Form.Control
                size="sm"
                value={npb.companyName}
                onChange={(e) => setNpb({ ...npb, companyName: e.target.value })}
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small fw-medium mb-1">Kota (Kop)</Form.Label>
              <Form.Control
                size="sm"
                value={npb.companyCity}
                onChange={(e) => setNpb({ ...npb, companyCity: e.target.value })}
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small fw-medium mb-1">Delivery No</Form.Label>
              <Form.Control
                size="sm"
                value={npb.deliveryNo}
                onChange={(e) => setNpb({ ...npb, deliveryNo: e.target.value })}
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small fw-medium mb-1">Means of Trans</Form.Label>
              <Form.Control
                size="sm"
                value={npb.meansOfTrans}
                onChange={(e) => setNpb({ ...npb, meansOfTrans: e.target.value })}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Means of Trans No.</Form.Label>
              <Form.Control
                size="sm"
                value={npb.meansOfTransNo}
                onChange={(e) => setNpb({ ...npb, meansOfTransNo: e.target.value })}
              />
            </Col>

            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Driver</Form.Label>
              <Form.Control
                size="sm"
                value={npb.driver}
                onChange={(e) => setNpb({ ...npb, driver: e.target.value })}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Carrier</Form.Label>
              <Form.Control
                size="sm"
                value={npb.carrier}
                onChange={(e) => setNpb({ ...npb, carrier: e.target.value })}
              />
            </Col>
            <Col md={2}>
              <Form.Label className="small fw-medium mb-1">Shift</Form.Label>
              <Form.Control
                size="sm"
                value={npb.shift}
                onChange={(e) => setNpb({ ...npb, shift: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Realization</Form.Label>
              <Form.Control
                size="sm"
                value={npb.realization}
                onChange={(e) => setNpb({ ...npb, realization: e.target.value })}
              />
            </Col>

            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">ETD</Form.Label>
              <Form.Control size="sm" value={npb.etd} onChange={(e) => setNpb({ ...npb, etd: e.target.value })} />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">ETA</Form.Label>
              <Form.Control size="sm" value={npb.eta} onChange={(e) => setNpb({ ...npb, eta: e.target.value })} />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Tanggal Tanda Tangan</Form.Label>
              <Form.Control
                size="sm"
                value={npb.signDate}
                onChange={(e) => setNpb({ ...npb, signDate: e.target.value })}
              />
            </Col>

            <Col md={6}>
              <Form.Label className="small fw-medium mb-1">Produced By</Form.Label>
              <Form.Control
                as="textarea"
                rows={2}
                size="sm"
                value={npb.producedBy}
                onChange={(e) => setNpb({ ...npb, producedBy: e.target.value })}
              />
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">PEFC/NON PEFC &amp; Kode</Form.Label>
              <div className="d-flex gap-2">
                <Form.Control
                  size="sm"
                  value={npb.pefcStatus}
                  onChange={(e) => setNpb({ ...npb, pefcStatus: e.target.value })}
                />
                <Form.Control
                  size="sm"
                  value={npb.pefcCode}
                  onChange={(e) => setNpb({ ...npb, pefcCode: e.target.value })}
                />
              </div>
            </Col>
            <Col md={3}>
              <Form.Label className="small fw-medium mb-1">Remarks</Form.Label>
              <Form.Control
                size="sm"
                value={npb.remarks}
                onChange={(e) => setNpb({ ...npb, remarks: e.target.value })}
              />
            </Col>
          </Row>

          <h3 className="h6 fw-semibold mb-2">Material (Baris 1&ndash;4)</h3>
          <Row className="g-2 mb-4">
            {materialRows.map((row, idx) => (
              <Col xs={12} key={idx}>
                <Row className="g-2 align-items-center">
                  <Col xs={1} className="small fw-semibold text-center">
                    #{idx + 1}
                  </Col>
                  <Col md={3}>
                    <Form.Control
                      size="sm"
                      placeholder="SC NO. / Material No"
                      value={row.materialNo}
                      onChange={(e) => updateMaterialRow(idx, 'materialNo', e.target.value)}
                    />
                  </Col>
                  <Col md={4}>
                    <Form.Control
                      size="sm"
                      placeholder="PO NO. / Material Description"
                      value={row.description}
                      onChange={(e) => updateMaterialRow(idx, 'description', e.target.value)}
                    />
                  </Col>
                  <Col md={2}>
                    <Form.Control
                      size="sm"
                      placeholder="PEFC / Lebar"
                      value={row.qtyLeft}
                      onChange={(e) => updateMaterialRow(idx, 'qtyLeft', e.target.value)}
                    />
                  </Col>
                  <Col md={2}>
                    <Form.Control
                      size="sm"
                      placeholder="GSM / Qty"
                      value={row.qtyRight}
                      onChange={(e) => updateMaterialRow(idx, 'qtyRight', e.target.value)}
                    />
                  </Col>
                </Row>
              </Col>
            ))}
          </Row>

          <h3 className="h6 fw-semibold mb-2">Daftar Roll (1&ndash;24)</h3>
          <Row className="g-3 mb-4">
            {[0, 12].map((offset) => (
              <Col lg={6} key={offset}>
                <div className="border rounded p-2">
                  {rollRows.slice(offset, offset + 12).map((r, localIdx) => {
                    const realIdx = offset + localIdx;
                    return (
                      <Row className="g-1 align-items-center mb-1" key={r.no}>
                        <Col xs={1} className="small text-center fw-semibold">
                          {r.no}
                        </Col>
                        <Col xs={4}>
                          <Form.Control
                            size="sm"
                            placeholder="Nomat"
                            value={r.nomat}
                            onChange={(e) => updateRollRow(realIdx, 'nomat', e.target.value)}
                          />
                        </Col>
                        <Col xs={5}>
                          <Form.Control
                            size="sm"
                            placeholder="ID Roll"
                            value={r.idRoll}
                            onChange={(e) => updateRollRow(realIdx, 'idRoll', e.target.value)}
                          />
                        </Col>
                        <Col xs={2}>
                          <Form.Control
                            size="sm"
                            placeholder="QTY"
                            value={r.qty}
                            onChange={(e) => updateRollRow(realIdx, 'qty', e.target.value)}
                          />
                        </Col>
                      </Row>
                    );
                  })}
                </div>
              </Col>
            ))}
          </Row>

          <Row className="g-3">
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Received By</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Nama penerima (opsional)"
                value={npb.receivedBy}
                onChange={(e) => setNpb({ ...npb, receivedBy: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Checked By</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Nama pemeriksa (opsional)"
                value={npb.checkedBy}
                onChange={(e) => setNpb({ ...npb, checkedBy: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="small fw-medium mb-1">Security</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Nama security (opsional)"
                value={npb.securityBy}
                onChange={(e) => setNpb({ ...npb, securityBy: e.target.value })}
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
            Preview Nota Penerimaan Barang (NPB) &mdash; Delivery No #{npb.deliveryNo}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-body-tertiary overflow-auto py-4">
          <NpbDocument npb={npb} materialRows={materialRows} rollRows={rollRows} />
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="outline-secondary" onClick={() => setShowPreview(false)}>
            Tutup
          </Button>
          <Button type="button" variant="primary" onClick={() => window.print()}>
            <i className="bi bi-printer me-1" aria-hidden="true" />
            Cetak NPB (A4)
          </Button>
        </Modal.Footer>
      </Modal>

      <div className="d-none d-print-block">
        <NpbDocument npb={npb} materialRows={materialRows} rollRows={rollRows} />
      </div>
    </>
  );
}
