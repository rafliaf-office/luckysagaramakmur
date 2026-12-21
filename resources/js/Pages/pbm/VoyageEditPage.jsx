import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { useNavigationHistory } from '../../context/NavigationHistoryContext';

const COMPASS_DIRECTIONS = [
  'Utara',
  'Timur Laut',
  'Timur',
  'Tenggara',
  'Selatan',
  'Barat Daya',
  'Barat',
  'Barat Laut',
];

export default function VoyageEditPage() {
  const { id: paramId, vesselId: paramVesselId, voyageId: paramVoyageId } = useParams();
  const id = paramVoyageId || paramId;
  const { goBack } = useNavigationHistory();

  const [vessel, setVessel] = useState(null);
  const [agents, setAgents] = useState([]);
  const [terminals, setTerminals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    agent_id: '',
    terminal_id: '',
    voyage_number: '',
    operation_type: 'discharge',
    berth_direction: 'Utara',
    eta: '',
    ata: '',
    etd: '',
    atd: '',
    status: 'scheduled',
    notes: '',
  });

  useEffect(() => {
    let active = true;
    api
      .get(`/voyages/${id}`)
      .then((res) => {
        if (!active) return;
        const d = res.data?.data ?? {};
        const v = d.voyage;
        const agentList = d.agents ?? [];
        const terminalList = d.terminals ?? [];
        setVessel(v?.vessel ?? null);
        setAgents(agentList);
        setTerminals(terminalList);
        if (v) {
          setForm({
            agent_id: String(v.agent_id || agentList[0]?.id || ''),
            terminal_id: String(v.terminal_id || terminalList[0]?.terminal_id || ''),
            voyage_number: v.voyage_number || '',
            operation_type: v.operation_type || 'discharge',
            berth_direction: v.berth_direction || 'Utara',
            eta: v.eta || '',
            ata: v.ata || '',
            etd: v.etd || '',
            atd: v.atd || '',
            status: v.status || 'scheduled',
            notes: v.notes || '',
          });
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err?.response?.data?.message || 'Gagal memuat data voyage.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const activeVesselId = paramVesselId || vessel?.id;
  const backPath = activeVesselId ? `/vessels/${activeVesselId}/voyages/${id}` : `/voyages/${id}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      await api.put(`/voyages/${id}`, form);
      goBack(backPath);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui kunjungan kapal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-0 shadow-sm w-100">
      <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h2 className="h5 fw-bold mb-1">Edit Kunjungan Kapal (Voyage)</h2>
          <p className="text-body-secondary small mb-0">
            Perbarui informasi agen, nomor voyage, terminal sandar, arah mata angin, dan jadwal kapal.
          </p>
        </div>
        <BackButton fallbackTo={backPath} fallbackLabel="Kembali ke Detail Voyage" />
      </Card.Header>

      <Card.Body className="p-4">

        {loading ? (
          <div className="py-5 text-center">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <Row className="g-3">
              {vessel && (
                <Col xs={12}>
                  <div className="p-3 rounded border bg-body-tertiary d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                      <div className="small text-body-secondary">Kapal</div>
                      <div className="fw-bold fs-6">{vessel.vessel_name}</div>
                      <div className="small text-body-secondary">
                        IMO: <code>{vessel.imo_number || '-'}</code> &middot; Tipe:{' '}
                        <strong>{vessel.vessel_type || '-'}</strong>
                      </div>
                    </div>
                    <Badge bg="primary">ID Kapal: #{vessel.id}</Badge>
                  </div>
                </Col>
              )}

              <Col md={12}>
                <Form.Label className="fw-medium">
                  Agen Kapal <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.agent_id}
                  onChange={(e) => setForm({ ...form, agent_id: e.target.value })}
                  required
                >
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={4}>
                <Form.Label className="fw-medium">
                  Nomor Voyage <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Contoh: 27"
                  value={form.voyage_number}
                  onChange={(e) => setForm({ ...form, voyage_number: e.target.value })}
                  required
                />
              </Col>
              <Col md={4}>
                <Form.Label className="fw-medium">Jenis Operasi</Form.Label>
                <Form.Select
                  value={form.operation_type}
                  onChange={(e) => setForm({ ...form, operation_type: e.target.value })}
                >
                  <option value="discharge">Bongkar (Discharge)</option>
                  <option value="loading">Muat (Loading)</option>
                  <option value="both">Bongkar &amp; Muat</option>
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label className="fw-medium">Status</Form.Label>
                <Form.Select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {['scheduled', 'anchored', 'berthed', 'working', 'completed', 'departed'].map((st) => (
                    <option key={st} value={st}>
                      {st.toUpperCase()}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={6}>
                <Form.Label className="fw-medium">
                  Lokasi Sandar / Terminal <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.terminal_id}
                  onChange={(e) => setForm({ ...form, terminal_id: e.target.value })}
                  required
                >
                  {terminals.map((term) => (
                    <option key={term.terminal_id} value={term.terminal_id}>
                      {term.terminal_second_name || term.terminal_name} ({term.terminal_code})
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={6}>
                <Form.Label className="fw-medium">Arah Mata Angin</Form.Label>
                <Form.Select
                  value={form.berth_direction}
                  onChange={(e) => setForm({ ...form, berth_direction: e.target.value })}
                >
                  {COMPASS_DIRECTIONS.map((dir) => (
                    <option key={dir} value={dir}>
                      {dir}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={3}>
                <Form.Label className="fw-medium">ETA (WIB)</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={form.eta}
                  onChange={(e) => setForm({ ...form, eta: e.target.value })}
                />
              </Col>
              <Col md={3}>
                <Form.Label className="fw-medium">ATA (WIB)</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={form.ata}
                  onChange={(e) => setForm({ ...form, ata: e.target.value })}
                />
              </Col>
              <Col md={3}>
                <Form.Label className="fw-medium">ETD (WIB)</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={form.etd}
                  onChange={(e) => setForm({ ...form, etd: e.target.value })}
                />
              </Col>
              <Col md={3}>
                <Form.Label className="fw-medium">ATD (WIB)</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={form.atd}
                  onChange={(e) => setForm({ ...form, atd: e.target.value })}
                />
              </Col>

              <Col xs={12}>
                <Form.Label className="fw-medium">Catatan Operasional</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </Col>
            </Row>

            <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
              <Button type="button" variant="outline-secondary" onClick={() => goBack(backPath)}>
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
