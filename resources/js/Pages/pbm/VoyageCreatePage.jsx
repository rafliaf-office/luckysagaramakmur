import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { useNavigationHistory } from '../../context/NavigationHistoryContext';

export default function VoyageCreatePage() {
  const navigate = useNavigate();
  const { goBack } = useNavigationHistory();
  const { vesselId: paramVesselId } = useParams();
  const presetVesselId = paramVesselId || '';

  const [vessels, setVessels] = useState([]);
  const [agents, setAgents] = useState([]);
  const [terminals, setTerminals] = useState([]);
  const [lastVoyageNumber, setLastVoyageNumber] = useState('');
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    vessel_id: presetVesselId,
    agent_id: '',
    terminal_id: '',
    voyage_number: '',
    operation_type: 'discharge',
    berth_location: '',
    berth_direction: 'Utara',
    eta: '',
    etd: '',
    status: 'scheduled',
    notes: '',
  });

  useEffect(() => {
    let active = true;
    api
      .get('/voyages', {
        params: presetVesselId ? { vessel_id: presetVesselId } : undefined,
      })
      .then((res) => {
        if (!active) return;
        const d = res.data?.data ?? {};
        const vesselList = d.vessels ?? [];
        const agentList = d.agents ?? [];
        const terminalList = d.terminals ?? [];
        const nextNumber = d.next_voyage_number || '';
        setVessels(vesselList);
        setAgents(agentList);
        setTerminals(terminalList);
        setLastVoyageNumber(d.last_voyage_number || '');
        setForm((prev) => ({
          ...prev,
          vessel_id: presetVesselId || prev.vessel_id || String(vesselList[0]?.id ?? ''),
          agent_id: prev.agent_id || String(agentList[0]?.id ?? ''),
          terminal_id: prev.terminal_id || String(terminalList[0]?.terminal_id ?? ''),
          voyage_number: prev.voyage_number || nextNumber,
        }));
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err?.response?.data?.message || 'Gagal memuat daftar kapal dan agen.');
        }
      })
      .finally(() => {
        if (active) setLoadingOptions(false);
      });

    return () => {
      active = false;
    };
  }, [presetVesselId]);

  const activeVesselId = presetVesselId || form.vessel_id;
  const selectedVessel = vessels.find((vs) => String(vs.id) === String(activeVesselId));

  const backPath = activeVesselId ? `/vessels/${activeVesselId}` : '/vessels';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.post('/voyages', {
        ...form,
        vessel_id: activeVesselId,
      });
      const created = res.data?.data?.voyage;
      if (activeVesselId) {
        navigate(`/vessels/${activeVesselId}`);
      } else if (created?.id) {
        navigate(`/voyages/${created.id}`);
      } else {
        navigate(backPath);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal membuat kunjungan kapal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-0 shadow-sm w-100">
      <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h2 className="h5 fw-bold mb-1">Buat Kunjungan Kapal (Voyage) Baru</h2>
          <p className="text-body-secondary small mb-0">
            Isi jadwal sandar dan kapal untuk menghasilkan checklist dokumen wajib otomatis.
          </p>
        </div>
        <BackButton
          fallbackTo={backPath}
          fallbackLabel={presetVesselId ? 'Kembali ke Daftar Voyage' : 'Kembali ke Kapal & Voyage'}
        />
      </Card.Header>

      <Card.Body className="p-4">
        <Alert variant="info" className="small py-2 mb-4">
          Sistem otomatis men-generate checklist 5 dokumen wajib (<code>PKK</code>, <code>PPKB</code>,{' '}
          <code>RKBM</code>, <code>BC11</code>, <code>SPPB</code>) dengan status awal <code>missing</code>.
        </Alert>


        {loadingOptions ? (
          <div className="py-5 text-center">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <Row className="g-3">
              {presetVesselId ? (
                <Col xs={12}>
                  <div className="p-3 rounded border bg-body-tertiary d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div>
                      <div className="small text-body-secondary">Kapal Terpilih (Otomatis)</div>
                      <div className="fw-bold fs-6">
                        {selectedVessel?.vessel_name || `Kapal #${presetVesselId}`}
                      </div>
                      {selectedVessel && (
                        <div className="small text-body-secondary">
                          IMO: <code>{selectedVessel.imo_number || '-'}</code> &middot; Tipe:{' '}
                          <strong>{selectedVessel.vessel_type || '-'}</strong>
                        </div>
                      )}
                    </div>
                    <Badge bg="primary">ID Kapal: #{presetVesselId}</Badge>
                  </div>
                </Col>
              ) : (
                <Col md={6}>
                  <Form.Label className="fw-medium">
                    Kapal <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={form.vessel_id}
                    onChange={(e) => setForm({ ...form, vessel_id: e.target.value })}
                    required
                  >
                    {vessels.map((vs) => (
                      <option key={vs.id} value={vs.id}>
                        {vs.vessel_name} ({vs.vessel_type || '-'})
                      </option>
                    ))}
                  </Form.Select>
                </Col>
              )}
              <Col md={presetVesselId ? 12 : 6}>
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
                {lastVoyageNumber && (
                  <Form.Text className="text-body-secondary">
                    Otomatis +1 dari data terakhir (<code>{lastVoyageNumber}</code>)
                  </Form.Text>
                )}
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
                  {['scheduled', 'anchored', 'berthed', 'working'].map((st) => (
                    <option key={st} value={st}>
                      {st.toUpperCase()}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={4}>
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
              <Col md={2}>
                <Form.Label className="fw-medium">Arah Mata Angin</Form.Label>
                <Form.Select
                  value={form.berth_direction}
                  onChange={(e) => setForm({ ...form, berth_direction: e.target.value })}
                >
                  {[
                    'Utara',
                    'Timur Laut',
                    'Timur',
                    'Tenggara',
                    'Selatan',
                    'Barat Daya',
                    'Barat',
                    'Barat Laut',
                  ].map((dir) => (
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
                <Form.Label className="fw-medium">ETD (WIB)</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={form.etd}
                  onChange={(e) => setForm({ ...form, etd: e.target.value })}
                />
              </Col>

              <Col xs={12}>
                <Form.Label className="fw-medium">Catatan Operasional</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  placeholder="Catatan tambahan terkait kunjungan kapal..."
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
                {submitting ? 'Menyimpan...' : 'Simpan & Generate Checklist'}
              </Button>
            </div>
          </form>
        )}
      </Card.Body>
    </Card>
  );
}
