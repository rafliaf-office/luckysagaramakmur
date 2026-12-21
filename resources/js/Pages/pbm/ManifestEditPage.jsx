import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import { useNavigationHistory } from '../../context/NavigationHistoryContext';
import { formatQty, getTonnageUnit, isPulpProfile } from '../../utils/format';

export default function ManifestEditPage() {
  const { id, vesselId: paramVesselId, voyageId: paramVoyageId } = useParams();
  const { goBack } = useNavigationHistory();

  const [manifest, setManifest] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [consignees, setConsignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    cargo_profile_id: '',
    consignee_id: '',
    bl_number: '',
    reference_numbers: '',
    cargo_category: '',
    commodity_name: '',
    manifest_qty: '',
    unit_type: 'UNIT',
    manifest_secondary_qty: '',
    secondary_unit_type: '',
    manifest_weight_mt: '',
    manifest_gross_weight_mt: '',
    manifest_net_weight_mt: '',
    origin_port: '',
    destination_port: '',
    specs_input: '',
  });

  useEffect(() => {
    let active = true;
    api
      .get(`/manifests/${id}`)
      .then((res) => {
        if (!active) return;
        const d = res.data?.data ?? {};
        const m = d.manifest;
        const profileList = d.cargo_profiles ?? [];
        const consigneeList = d.consignees ?? [];
        setManifest(m ?? null);
        setProfiles(profileList);
        setConsignees(consigneeList);
        if (m) {
          setForm({
            cargo_profile_id: String(m.cargo_profile_id ?? m.cargo_profile?.id ?? profileList[0]?.id ?? ''),
            consignee_id: String(m.consignee_id ?? m.consignee?.id ?? consigneeList[0]?.id ?? ''),
            bl_number: m.bl_number || '',
            reference_numbers: m.reference_numbers || '',
            cargo_category: m.cargo_category || '',
            commodity_name: m.commodity_name || '',
            manifest_qty: m.manifest_qty !== null && m.manifest_qty !== undefined ? String(Number(m.manifest_qty)) : '',
            unit_type: m.unit_type || m.cargo_profile?.default_primary_unit || 'UNIT',
            manifest_secondary_qty:
              m.manifest_secondary_qty !== null && m.manifest_secondary_qty !== undefined
                ? String(Number(m.manifest_secondary_qty))
                : '',
            secondary_unit_type: m.secondary_unit_type || m.cargo_profile?.default_secondary_unit || '',
            manifest_weight_mt:
              m.manifest_weight_mt !== null && m.manifest_weight_mt !== undefined
                ? String(Number(m.manifest_weight_mt))
                : '',
            manifest_gross_weight_mt:
              m.manifest_gross_weight_mt !== null && m.manifest_gross_weight_mt !== undefined
                ? String(Number(m.manifest_gross_weight_mt))
                : m.manifest_weight_mt !== null && m.manifest_weight_mt !== undefined && Number(m.manifest_weight_mt) > 0
                  ? String(Number(m.manifest_weight_mt))
                  : '',
            manifest_net_weight_mt:
              m.manifest_net_weight_mt !== null && m.manifest_net_weight_mt !== undefined
                ? String(Number(m.manifest_net_weight_mt))
                : '',
            origin_port: m.origin_port || '',
            destination_port: m.destination_port || '',
            specs_input: Array.isArray(m.specifications)
              ? m.specifications.map((s) => (typeof s === 'string' ? s : s.spec_label)).filter(Boolean).join(', ')
              : '',
          });
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err?.response?.data?.message || 'Gagal memuat data manifest.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const activeVesselId = paramVesselId || manifest?.vessel_id || manifest?.voyage?.vessel_id;
  const activeVoyageId = paramVoyageId || manifest?.voyage_id || manifest?.voyage?.id;
  const backPath =
    activeVesselId && activeVoyageId
      ? `/vessels/${activeVesselId}/voyages/${activeVoyageId}/manifests`
      : activeVoyageId
        ? `/voyages/${activeVoyageId}`
        : `/manifests/${id}`;

  const activeProfile =
    profiles.find((p) => String(p.id) === String(form.cargo_profile_id)) ?? manifest?.cargo_profile ?? profiles[0];
  const isBulk = activeProfile?.handling_mode === 'bulk';
  const tonnageUnit = getTonnageUnit(activeProfile);
  const isPulp = isPulpProfile(activeProfile);

  const handleProfileChange = (profileId) => {
    const profile = profiles.find((p) => String(p.id) === String(profileId));
    setForm((prev) => {
      const qtyNum = Number(prev.manifest_qty);
      const defaultGross = Number(profile?.default_gross_weight_mt ?? profile?.default_weight_mt ?? 0);
      const defaultNet = Number(profile?.default_net_weight_mt ?? 0);
      const nextGross =
        defaultGross > 0 && qtyNum > 0
          ? String(Number((qtyNum * defaultGross).toFixed(3)))
          : prev.manifest_gross_weight_mt;
      const nextNet =
        defaultNet > 0 && qtyNum > 0
          ? String(Number((qtyNum * defaultNet).toFixed(3)))
          : prev.manifest_net_weight_mt;

      return {
        ...prev,
        cargo_profile_id: profileId,
        unit_type: profile?.default_primary_unit ?? prev.unit_type,
        secondary_unit_type: profile?.use_secondary_unit ? profile?.default_secondary_unit ?? '' : '',
        manifest_gross_weight_mt: nextGross,
        manifest_net_weight_mt: nextNet,
        manifest_weight_mt: nextGross || nextNet || prev.manifest_weight_mt,
      };
    });
  };

  const handleManifestQtyChange = (val) => {
    const defaultGross = Number(activeProfile?.default_gross_weight_mt ?? activeProfile?.default_weight_mt ?? 0);
    const defaultNet = Number(activeProfile?.default_net_weight_mt ?? 0);
    const qtyNum = Number(val);
    setForm((prev) => {
      const nextGross =
        defaultGross > 0
          ? qtyNum > 0
            ? String(Number((qtyNum * defaultGross).toFixed(3)))
            : ''
          : prev.manifest_gross_weight_mt;
      const nextNet =
        defaultNet > 0
          ? qtyNum > 0
            ? String(Number((qtyNum * defaultNet).toFixed(3)))
            : ''
          : prev.manifest_net_weight_mt;

      return {
        ...prev,
        manifest_qty: val,
        manifest_gross_weight_mt: nextGross,
        manifest_net_weight_mt: nextNet,
        manifest_weight_mt: nextGross || nextNet || prev.manifest_weight_mt,
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      await api.put(`/manifests/${id}`, form);
      goBack(backPath);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui manifest.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border-0 shadow-sm w-100">
      <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h2 className="h5 fw-bold mb-1">Edit Manifest Muatan</h2>
          <p className="text-body-secondary small mb-0">
            Perbarui detail B/L, komoditas, profil muatan, consignee, target kuantitas, dan spesifikasi muatan.
          </p>
        </div>
        <BackButton
          fallbackTo={backPath}
          fallbackLabel={
            activeVesselId && activeVoyageId
              ? 'Kembali ke Manifest'
              : activeVoyageId
                ? 'Kembali ke Detail Voyage'
                : 'Kembali ke Detail Manifest'
          }
        />
      </Card.Header>

      <Card.Body className="p-4">

        {loading ? (
          <div className="py-5 text-center">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : (
          <Form onSubmit={handleSubmit}>
            {manifest?.voyage && (
              <div className="alert alert-secondary py-2 px-3 mb-4 d-flex flex-wrap align-items-center gap-2">
                <i className="bi bi-tsunami text-primary" aria-hidden="true" />
                <span className="small">Kapal &amp; Voyage:</span>
                <strong>{manifest.voyage.vessel?.vessel_name || '-'}</strong>
                <Badge bg="primary">{manifest.voyage.voyage_number}</Badge>
                <span className="text-body-secondary small ms-auto">
                  B/L: <code>{manifest.bl_number}</code>
                </span>
              </div>
            )}

            <Row className="g-3">
              <Col xs={12} md={4}>
                <Form.Label className="small fw-medium">
                  Profil Muatan <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.cargo_profile_id}
                  onChange={(e) => handleProfileChange(e.target.value)}
                  required
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.handling_mode})
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} md={4}>
                <Form.Label className="small fw-medium">
                  Consignee <span className="text-danger">*</span>
                </Form.Label>
                <Form.Select
                  value={form.consignee_id}
                  onChange={(e) => setForm({ ...form, consignee_id: e.target.value })}
                  required
                >
                  {consignees.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12} md={4}>
                <Form.Label className="small fw-medium">
                  Nomor B/L <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={form.bl_number}
                  onChange={(e) => setForm({ ...form, bl_number: e.target.value })}
                  required
                />
              </Col>

              <Col xs={12} md={6}>
                <Form.Label className="small fw-medium">
                  Komoditas <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={form.commodity_name}
                  onChange={(e) => setForm({ ...form, commodity_name: e.target.value })}
                  required
                />
              </Col>

              <Col xs={12} md={6}>
                <Form.Label className="small fw-medium">
                  Kategori / Judul WA <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={form.cargo_category}
                  onChange={(e) => setForm({ ...form, cargo_category: e.target.value })}
                  placeholder="TISSUE ROLL LOCAL"
                  required
                />
              </Col>

              <Col xs={12} lg={activeProfile?.use_secondary_unit ? 6 : 12}>
                <Form.Label className="small fw-medium">
                  Target Qty Utama <span className="text-danger">*</span>
                </Form.Label>
                <InputGroup>
                  <Form.Control
                    type="number"
                    step={isBulk ? 'any' : '1'}
                    min="0"
                    value={form.manifest_qty}
                    onChange={(e) => handleManifestQtyChange(e.target.value)}
                    required
                  />
                  <Form.Control
                    className="unit-input-auto"
                    htmlSize={Math.max(3, (form.unit_type || '').length + 1)}
                    value={form.unit_type}
                    onChange={(e) => setForm({ ...form, unit_type: e.target.value })}
                    required
                  />
                </InputGroup>
              </Col>

              {activeProfile?.use_secondary_unit && (
                <Col xs={12} lg={6}>
                  <Form.Label className="small fw-medium">Target Qty Sekunder</Form.Label>
                  <InputGroup>
                    <Form.Control
                      type="number"
                      step="1"
                      min="0"
                      value={form.manifest_secondary_qty}
                      onChange={(e) => setForm({ ...form, manifest_secondary_qty: e.target.value })}
                    />
                    <Form.Control
                      className="unit-input-auto"
                      htmlSize={Math.max(3, (form.secondary_unit_type || '').length + 1)}
                      value={form.secondary_unit_type}
                      onChange={(e) => setForm({ ...form, secondary_unit_type: e.target.value })}
                    />
                  </InputGroup>
                </Col>
              )}

              <Col xs={12} md={6}>
                <Form.Label className="small fw-medium">Berat Kotor ({tonnageUnit})</Form.Label>
                <Form.Control
                  type="number"
                  step="any"
                  min="0"
                  value={form.manifest_gross_weight_mt}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      manifest_gross_weight_mt: e.target.value,
                      manifest_weight_mt: e.target.value || form.manifest_net_weight_mt || '0',
                    })
                  }
                />
                {Number(activeProfile?.default_gross_weight_mt || 0) > 0 && (
                  <Form.Text className="text-body-secondary">
                    Otomatis: {formatQty(activeProfile.default_gross_weight_mt, 4)} {tonnageUnit} / {activeProfile.default_primary_unit}
                  </Form.Text>
                )}
              </Col>

              <Col xs={12} md={6}>
                <Form.Label className="small fw-medium">Berat Bersih ({tonnageUnit})</Form.Label>
                <Form.Control
                  type="number"
                  step="any"
                  min="0"
                  value={form.manifest_net_weight_mt}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      manifest_net_weight_mt: e.target.value,
                      manifest_weight_mt: form.manifest_gross_weight_mt || e.target.value || '0',
                    })
                  }
                />
                {Number(activeProfile?.default_net_weight_mt || 0) > 0 && (
                  <Form.Text className="text-body-secondary">
                    Otomatis: {formatQty(activeProfile.default_net_weight_mt, 4)} {tonnageUnit} / {activeProfile.default_primary_unit}
                  </Form.Text>
                )}
              </Col>

              <Col xs={12} md={6}>
                <Form.Label className="small fw-medium">Pelabuhan Asal (POL)</Form.Label>
                <Form.Control
                  value={form.origin_port}
                  onChange={(e) => setForm({ ...form, origin_port: e.target.value })}
                  placeholder="Opsional"
                />
              </Col>

              <Col xs={12} md={6}>
                <Form.Label className="small fw-medium">Pelabuhan Tujuan (POD)</Form.Label>
                <Form.Control
                  value={form.destination_port}
                  onChange={(e) => setForm({ ...form, destination_port: e.target.value })}
                  placeholder="Opsional"
                />
              </Col>

              <Col xs={12}>
                <Form.Label className="small fw-medium">
                  Referensi ({activeProfile?.ref_label || 'B/L'})
                </Form.Label>
                <Form.Control
                  value={form.reference_numbers}
                  onChange={(e) => setForm({ ...form, reference_numbers: e.target.value })}
                  placeholder="64005148, 64006079"
                />
              </Col>

              {!isPulp && (
                <Col xs={12}>
                  <Form.Label className="small fw-medium">
                    Daftar {activeProfile?.spec_label || 'Spesifikasi'} (pisah koma)
                  </Form.Label>
                  <Form.Control
                    value={form.specs_input}
                    onChange={(e) => setForm({ ...form, specs_input: e.target.value })}
                    placeholder="FC 13.5 GSM, FC 14.4 GSM"
                  />
                  <Form.Text className="text-body-secondary">
                    Spesifikasi yang sudah terpakai pada riwayat ritase tidak akan terhapus otomatis.
                  </Form.Text>
                </Col>
              )}

              <Col xs={12} className="d-flex justify-content-end gap-2 pt-3 border-top mt-4">
                <Button type="button" variant="outline-secondary" onClick={() => goBack(backPath)}>
                  Batal
                </Button>
                <Button type="submit" variant="warning" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                </Button>
              </Col>
            </Row>
          </Form>
        )}
      </Card.Body>
    </Card>
  );
}
