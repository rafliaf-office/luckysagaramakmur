import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { useNavigationHistory } from '../../context/NavigationHistoryContext';

export default function VesselEditPage() {
  const { id } = useParams();
  const { goBack } = useNavigationHistory();

  const [vesselTypes, setVesselTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [form, setForm] = useState({
    imo_number: '',
    vessel_name: '',
    call_sign: '',
    flag: '',
    vessel_type_id: '',
    gross_tonnage: '',
    dwt: '',
  });

  useEffect(() => {
    let active = true;
    api
      .get(`/vessels/${id}`)
      .then((res) => {
        if (!active) return;
        const d = res.data?.data ?? {};
        const v = d.vessel;
        const types = d.vessel_types ?? [];
        setVesselTypes(types);
        if (v) {
          setForm({
            imo_number: v.imo_number || '',
            vessel_name: v.vessel_name || '',
            call_sign: v.call_sign || '',
            flag: v.flag || '',
            vessel_type_id: String(v.vessel_type_id || types[0]?.id || ''),
            gross_tonnage: v.gross_tonnage ?? '',
            dwt: v.dwt ?? '',
          });
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err?.response?.data?.message || 'Gagal memuat data kapal.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      await api.put(`/vessels/${id}`, form);
      goBack(`/vessels/${id}`);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui data kapal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-0 shadow-sm w-100">
      <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h2 className="h5 fw-bold mb-1">Edit Data Kapal</h2>
          <p className="text-body-secondary small mb-0">
            Perbarui identitas dan spesifikasi kapal pada sistem PBM.
          </p>
        </div>
        <BackButton fallbackTo={`/vessels/${id}`} fallbackLabel="Kembali ke Kapal & Voyage" />
      </Card.Header>

      <Card.Body className="p-4">

        {loading ? (
          <div className="py-5 text-center">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label className="fw-medium">
                  Nama Kapal <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={form.vessel_name}
                  onChange={(e) => setForm({ ...form, vessel_name: e.target.value })}
                  required
                />
              </Col>
              <Col md={6}>
                <Form.Label className="fw-medium">IMO Number</Form.Label>
                <Form.Control
                  value={form.imo_number}
                  onChange={(e) => setForm({ ...form, imo_number: e.target.value })}
                />
              </Col>
              <Col md={4}>
                <Form.Label className="fw-medium">Call Sign</Form.Label>
                <Form.Control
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
                  value={form.gross_tonnage}
                  onChange={(e) => setForm({ ...form, gross_tonnage: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label className="fw-medium">Deadweight Tonnage (DWT)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  value={form.dwt}
                  onChange={(e) => setForm({ ...form, dwt: e.target.value })}
                />
              </Col>
            </Row>

            <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
              <Button type="button" variant="outline-secondary" onClick={() => goBack(`/vessels/${id}`)}>
                Batal
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                <i className="bi bi-check-lg me-1" aria-hidden="true" />
                {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </div>
          </form>
        )}
      </Card.Body>
    </Card>
  );
}
