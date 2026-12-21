import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { useNavigationHistory } from '../../context/NavigationHistoryContext';

export default function VesselCreatePage() {
  const { goBack } = useNavigationHistory();
  const [vesselTypes, setVesselTypes] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [form, setForm] = useState({
    imo_number: '',
    vessel_name: '',
    call_sign: '',
    flag: 'Indonesia',
    vessel_type_id: '',
    gross_tonnage: '',
    dwt: '',
  });

  useEffect(() => {
    let active = true;
    api
      .get('/masters')
      .then((res) => {
        if (!active) return;
        const types = res.data?.data?.vessel_types ?? [];
        setVesselTypes(types);
        setForm((prev) => ({
          ...prev,
          vessel_type_id: prev.vessel_type_id || String(types[0]?.id ?? ''),
        }));
      })
      .catch(() => {
        // Keep form usable even if options fail to load
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      await api.post('/masters/vessels', form);
      goBack('/vessels');
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menambah data kapal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-0 shadow-sm w-100">
      <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h2 className="h5 fw-bold mb-1">Tambah Data Kapal</h2>
          <p className="text-body-secondary small mb-0">
            Lengkapi identitas kapal untuk digunakan pada skema kunjungan kapal &amp; voyage.
          </p>
        </div>
        <BackButton fallbackTo="/vessels" fallbackLabel="Kembali ke Kapal & Voyage" />
      </Card.Header>

      <Card.Body className="p-4">

        <form onSubmit={handleSubmit}>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label className="fw-medium">
                Nama Kapal <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                placeholder="Contoh: KM. LBN 3"
                value={form.vessel_name}
                onChange={(e) => setForm({ ...form, vessel_name: e.target.value })}
                required
              />
            </Col>
            <Col md={6}>
              <Form.Label className="fw-medium">IMO Number</Form.Label>
              <Form.Control
                placeholder="Contoh: 9345671"
                value={form.imo_number}
                onChange={(e) => setForm({ ...form, imo_number: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="fw-medium">Call Sign</Form.Label>
              <Form.Control
                placeholder="Contoh: YB4412"
                value={form.call_sign}
                onChange={(e) => setForm({ ...form, call_sign: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="fw-medium">Bendera</Form.Label>
              <Form.Control
                value={form.flag}
                onChange={(e) => setForm({ ...form, flag: e.target.value })}
              />
            </Col>
            <Col md={4}>
              <Form.Label className="fw-medium">
                Tipe Kapal <span className="text-danger">*</span>
              </Form.Label>
              <Form.Select
                value={form.vessel_type_id}
                onChange={(e) => setForm({ ...form, vessel_type_id: e.target.value })}
                required
              >
                {vesselTypes.map((vt) => (
                  <option key={vt.id} value={vt.id}>
                    {vt.name}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label className="fw-medium">Gross Tonnage (GT)</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                placeholder="0.00"
                value={form.gross_tonnage}
                onChange={(e) => setForm({ ...form, gross_tonnage: e.target.value })}
              />
            </Col>
            <Col md={6}>
              <Form.Label className="fw-medium">Deadweight Tonnage (DWT)</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                placeholder="0.00"
                value={form.dwt}
                onChange={(e) => setForm({ ...form, dwt: e.target.value })}
              />
            </Col>
          </Row>

          <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <Button type="button" variant="outline-secondary" onClick={() => goBack('/vessels')}>
              Batal
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              <i className="bi bi-check-lg me-1" aria-hidden="true" />
              {submitting ? 'Menyimpan...' : 'Simpan Data Kapal'}
            </Button>
          </div>
        </form>
      </Card.Body>
    </Card>
  );
}
