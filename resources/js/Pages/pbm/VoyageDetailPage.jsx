import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Collapse, Form, InputGroup, ListGroup, ProgressBar, Row, Spinner } from 'react-bootstrap';
import Table from '../../components/SortableTable';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatIdr, formatNumber, formatQty, getTonnageUnit, isPulpProfile } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

const DOC_BADGE = {
  verified: 'success',
  uploaded: 'info',
  missing: 'danger',
  rejected: 'danger',
  expired: 'danger',
};

export default function VoyageDetailPage({ section = 'overview' }) {
  const { id: paramId, vesselId: paramVesselId, voyageId: paramVoyageId } = useParams();
  const id = paramVoyageId || paramId;
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteManifestTarget, setDeleteManifestTarget] = useState(null);
  const [deleteInvoiceTarget, setDeleteInvoiceTarget] = useState(null);
  const [deletingItem, setDeletingItem] = useState(false);

  const [statusForm, setStatusForm] = useState({ status: 'scheduled', berth_location: '', ata: '' });
  const [docEdits, setDocEdits] = useState({});
  const [docFiles, setDocFiles] = useState({});

  const [showAddManifest, setShowAddManifest] = useState(false);
  const [manifestModeFilter, setManifestModeFilter] = useState('');
  const [manifestForm, setManifestForm] = useState({
    cargo_profile_id: '',
    consignee_id: '',
    bl_number: '',
    commodity_name: '',
    cargo_category: '',
    reference_numbers: '',
    manifest_qty: '',
    unit_type: '',
    manifest_secondary_qty: '',
    secondary_unit_type: '',
    manifest_weight_mt: '0',
    manifest_gross_weight_mt: '',
    manifest_net_weight_mt: '',
    specs_input: '',
  });

  const [sofForm, setSofForm] = useState({
    event_time: new Date().toISOString().slice(0, 16),
    event_category: 'operation',
    description: '',
  });

  const [eqForm, setEqForm] = useState({
    tariff_id: '',
    equipment_name: '',
    start_time: new Date().toISOString().slice(0, 16),
    duration_qty: '1',
  });

  const [billToPartnerId, setBillToPartnerId] = useState('');

  const canManageVoyage = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS]);
  const canUpdateDoc = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.DOC_OFFICER]);
  const canVerifyDoc = hasRole([ROLES.SUPERADMIN, ROLES.DOC_OFFICER]);
  const canCreateManifest = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.DOC_OFFICER]);
  const canRecordSof = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.TALLY, ROLES.DOC_OFFICER]);
  const canRecordEquip = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.TALLY]);
  const canCreateInvoice = hasRole([ROLES.SUPERADMIN, ROLES.FINANCE]);

  const loadVoyage = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/voyages/${id}`);
      const d = res.data?.data;
      setData(d);
      setStatusForm({
        status: d.voyage.status,
        berth_location: d.voyage.berth_location || '',
        ata: d.voyage.ata || '',
      });

      const initDocs = {};
      (d.documents ?? []).forEach((doc) => {
        initDocs[doc.id] = {
          document_number: doc.document_number || '',
          expiry_date: doc.expiry_date || '',
          verification_status: doc.verification_status === 'missing' ? 'uploaded' : doc.verification_status,
        };
      });
      setDocEdits(initDocs);

      const firstProfile = d.cargo_profiles?.[0];
      setManifestForm((prev) => ({
        ...prev,
        cargo_profile_id: prev.cargo_profile_id || String(firstProfile?.id ?? ''),
        consignee_id: prev.consignee_id || String(d.consignees?.[0]?.id ?? ''),
        unit_type: prev.unit_type || (firstProfile?.default_primary_unit ?? 'UNIT'),
        secondary_unit_type: prev.secondary_unit_type || (firstProfile?.default_secondary_unit ?? ''),
      }));
      setEqForm((prev) => ({ ...prev, tariff_id: prev.tariff_id || String(d.tariffs?.[0]?.id ?? '') }));
      setBillToPartnerId((prev) => prev || String(d.bill_to_partners?.[0]?.id ?? ''));
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat detail kapal.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadVoyage();
  }, [loadVoyage]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    setNotice('');
    try {
      await api.patch(`/voyages/${id}/status`, statusForm);
      setNotice('Status kunjungan kapal diperbarui.');
      await loadVoyage();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui status.');
    }
  };

  const handleSaveDoc = async (docId) => {
    setNotice('');
    setErrorMsg('');
    const edit = docEdits[docId] || {};
    const fd = new FormData();
    fd.append('document_number', edit.document_number || '');
    fd.append('expiry_date', edit.expiry_date || '');
    fd.append('verification_status', edit.verification_status || 'uploaded');
    if (docFiles[docId]) {
      fd.append('file', docFiles[docId]);
    }
    try {
      await api.post(`/voyage-documents/${docId}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setNotice('Dokumen kapal berhasil diperbarui.');
      await loadVoyage();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui dokumen.');
    }
  };

  const handleProfileChange = (profileId) => {
    const profile = data?.cargo_profiles?.find((p) => String(p.id) === String(profileId));
    setManifestForm((prev) => {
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
        unit_type: profile?.default_primary_unit ?? 'UNIT',
        secondary_unit_type: profile?.use_secondary_unit ? profile?.default_secondary_unit ?? '' : '',
        manifest_gross_weight_mt: nextGross,
        manifest_net_weight_mt: nextNet,
        manifest_weight_mt: nextGross || nextNet || prev.manifest_weight_mt,
      };
    });
  };

  const handleManifestQtyChange = (val) => {
    const profile =
      data?.cargo_profiles?.find((p) => String(p.id) === String(manifestForm.cargo_profile_id)) ??
      data?.cargo_profiles?.[0];
    const defaultGross = Number(profile?.default_gross_weight_mt ?? profile?.default_weight_mt ?? 0);
    const defaultNet = Number(profile?.default_net_weight_mt ?? 0);
    const qtyNum = Number(val);

    setManifestForm((prev) => {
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

  const handleCreateManifest = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      const res = await api.post(`/voyages/${id}/manifests`, manifestForm);
      const created = res.data?.data?.manifest;
      if (created?.id) {
        navigate(`/vessels/${paramVesselId || data?.voyage?.vessel_id}/voyages/${id}/manifests/${created.id}`);
      } else {
        setShowAddManifest(false);
        await loadVoyage();
      }
    } catch (err) {
      const msg =
        err?.response?.data?.errors?.bl_number?.[0] ||
        err?.response?.data?.message ||
        'Gagal menambah manifest.';
      setErrorMsg(msg);
    }
  };

  const handleAddSof = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/voyages/${id}/sof`, sofForm);
      setSofForm((prev) => ({ ...prev, description: '' }));
      setNotice('Catatan SOF ditambahkan.');
      await loadVoyage();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal mencatat SOF.');
    }
  };

  const handleAddEquip = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/voyages/${id}/equipment`, eqForm);
      setEqForm((prev) => ({ ...prev, equipment_name: '' }));
      setNotice('Pemakaian alat dicatat.');
      await loadVoyage();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal mencatat alat.');
    }
  };

  const handleGenerateProforma = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/invoices/from-voyage', {
        voyage_id: id,
        bill_to_partner_id: billToPartnerId,
      });
      const inv = res.data?.data?.invoice;
      if (inv?.id) {
        navigate(`/invoices/${inv.id}`);
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal membuat proforma.');
    }
  };

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!data) {
    return <Alert variant="danger">{errorMsg || 'Kunjungan kapal tidak ditemukan.'}</Alert>;
  }

  const { voyage, completeness, documents, manifests, statement_of_facts: sofList, equipment_usages: equipList, cargo_profiles: profiles, consignees, tariffs, bill_to_partners: partners } = data;
  const activeProfile = profiles?.find((p) => String(p.id) === String(manifestForm.cargo_profile_id));
  const activeTonnageUnit = getTonnageUnit(activeProfile);
  const isActivePulp = isPulpProfile(activeProfile);
  const activeVesselId = paramVesselId || voyage.vessel_id;
  const voyageBasePath = `/vessels/${activeVesselId}/voyages/${voyage.id}`;

  return (
    <>
      {section === 'overview' ? (
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <BackButton fallbackTo={`/vessels/${activeVesselId}`} fallbackLabel="Kembali ke Daftar Voyage" />
        </div>
      ) : (
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <BackButton fallbackTo={voyageBasePath} fallbackLabel="Kembali ke Detail Voyage" />
          <div className="d-flex flex-wrap gap-1">
            <Link
              to={`${voyageBasePath}/documents`}
              className={`btn btn-sm ${section === 'documents' ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              <i className="bi bi-file-earmark-check me-1" aria-hidden="true" />
              Dokumen ({completeness.verified}/{completeness.total})
            </Link>
            <Link
              to={`${voyageBasePath}/manifests`}
              className={`btn btn-sm ${section === 'manifests' ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              <i className="bi bi-boxes me-1" aria-hidden="true" />
              Manifest ({manifests?.length ?? 0})
            </Link>
            <Link
              to={`${voyageBasePath}/invoices`}
              className={`btn btn-sm ${section === 'invoices' ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              <i className="bi bi-receipt-cutoff me-1" aria-hidden="true" />
              Tagihan ({data?.invoices?.length ?? 0})
            </Link>
          </div>
        </div>
      )}


      {section === 'overview' && (
        <>
          {completeness?.missing_or_expired > 0 && (
            <Alert variant="danger" className="d-flex align-items-center gap-2 shadow-sm">
              <i className="bi bi-exclamation-triangle-fill fs-5" aria-hidden="true" />
              <div>
                <strong>Perhatian Kelengkapan Dokumen:</strong> Terdapat <strong>{completeness.missing_or_expired}</strong> dokumen wajib yang kurang, ditolak, atau kedaluwarsa ({completeness.verified}/{completeness.total} Lengkap).
              </div>
            </Alert>
          )}

          <Row className="g-3 mb-4">
        <Col lg={8}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                <div>
                  <h2 className="h5 fw-bold mb-1">
                    {voyage.vessel?.vessel_name} <Badge bg="primary">{voyage.voyage_number}</Badge>
                  </h2>
                  <div className="text-body-secondary small">
                    Agen: <strong>{voyage.agent?.name}</strong> &middot; Dermaga:{' '}
                    <strong>{voyage.berth_location || '-'}</strong> &middot; Operasi:{' '}
                    <strong className="text-uppercase">{voyage.operation_type}</strong>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  {canManageVoyage && (
                    <Link
                      to={`/vessels/${paramVesselId || voyage.vessel_id}/voyages/${voyage.id}/edit`}
                      className="btn btn-sm btn-outline-warning"
                    >
                      <i className="bi bi-pencil me-1" aria-hidden="true" />
                      Edit Voyage
                    </Link>
                  )}
                  <Badge bg="secondary" className="fs-6">
                    {String(voyage.status).toUpperCase()}
                  </Badge>
                </div>
              </div>

              {canManageVoyage && (
                <form onSubmit={handleUpdateStatus} className="row g-2 align-items-end border-top pt-3">
                  <Col sm={4} md={3}>
                    <Form.Label className="small mb-1">Status Kapal</Form.Label>
                    <Form.Select
                      size="sm"
                      value={statusForm.status}
                      onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
                    >
                      {['scheduled', 'anchored', 'berthed', 'working', 'completed', 'departed'].map((st) => (
                        <option key={st} value={st}>
                          {st.toUpperCase()}
                        </option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col sm={4} md={3}>
                    <Form.Label className="small mb-1">Dermaga</Form.Label>
                    <Form.Control
                      size="sm"
                      value={statusForm.berth_location}
                      onChange={(e) => setStatusForm({ ...statusForm, berth_location: e.target.value })}
                    />
                  </Col>
                  <Col sm={4} md={3}>
                    <Form.Label className="small mb-1">ATA (WIB)</Form.Label>
                    <Form.Control
                      size="sm"
                      type="datetime-local"
                      value={statusForm.ata}
                      onChange={(e) => setStatusForm({ ...statusForm, ata: e.target.value })}
                    />
                  </Col>
                  <Col md={3}>
                    <Button type="submit" size="sm" variant="primary" className="w-100">
                      Update Status
                    </Button>
                  </Col>
                </form>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold">Rasio Dokumen Wajib</span>
                <Badge bg={completeness.percent === 100 ? 'success' : 'warning'}>
                  {completeness.verified}/{completeness.total} Lengkap
                </Badge>
              </div>
              <ProgressBar
                now={completeness.percent}
                variant={completeness.percent === 100 ? 'success' : 'warning'}
                className="mb-3"
                style={{ height: '10px' }}
              />

              {canCreateInvoice && (
                <form onSubmit={handleGenerateProforma} className="border-top pt-2">
                  <Form.Label className="small fw-medium mb-1">Generate Proforma Tagihan:</Form.Label>
                  <InputGroup size="sm">
                    <Form.Select
                      value={billToPartnerId}
                      onChange={(e) => setBillToPartnerId(e.target.value)}
                      required
                    >
                      {partners?.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Form.Select>
                    <Button type="submit" variant="success">
                      Buat Proforma
                    </Button>
                  </InputGroup>
                </form>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="g-4 mb-4">
          <Col md={4}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <span className="kpi-icon-box bg-warning-subtle text-warning-emphasis">
                    <i className="bi bi-file-earmark-check-fill" aria-hidden="true" />
                  </span>
                  <div className="d-flex gap-1">
                    <Badge bg={completeness.percent === 100 ? 'success' : 'warning'}>
                      {completeness.verified}/{completeness.total} Lengkap
                    </Badge>
                    {completeness.missing_or_expired > 0 && (
                      <Badge bg="danger">{completeness.missing_or_expired} Alert</Badge>
                    )}
                  </div>
                </div>
                <h3 className="h5 fw-bold mb-1">Dokumen Kapal &amp; SOF</h3>
                <p className="text-body-secondary small flex-grow-1">
                  Checklist dokumen kepelabuhanan &amp; bea cukai (PKK, PPKB, RKBM, BC 1.1, SPPB) serta catatan Statement of Facts ({sofList?.length ?? 0} catatan).
                </p>
                <Link to={`${voyageBasePath}/documents`} className="btn btn-primary btn-sm w-100 fw-semibold">
                  Buka Dokumen &amp; SOF
                  <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                </Link>
              </Card.Body>
            </Card>
          </Col>

          <Col md={4}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <span className="kpi-icon-box bg-info-subtle text-info-emphasis">
                    <i className="bi bi-boxes" aria-hidden="true" />
                  </span>
                  <Badge bg="info">{manifests?.length ?? 0} Manifest</Badge>
                </div>
                <h3 className="h5 fw-bold mb-1">Muatan &amp; Manifest</h3>
                <p className="text-body-secondary small flex-grow-1">
                  Daftar manifest kargo kemasan dan curah, input ritase truk, log timbangan curah, serta generator rekap WhatsApp.
                </p>
                <Link to={`${voyageBasePath}/manifests`} className="btn btn-primary btn-sm w-100 fw-semibold">
                  Buka Manifest
                  <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                </Link>
              </Card.Body>
            </Card>
          </Col>

          <Col md={4}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start mb-3">
                  <span className="kpi-icon-box bg-success-subtle text-success-emphasis">
                    <i className="bi bi-receipt-cutoff" aria-hidden="true" />
                  </span>
                  <div className="d-flex gap-1">
                    <Badge bg="success">{data?.invoices?.length ?? 0} Tagihan</Badge>
                    <Badge bg="secondary">{equipList?.length ?? 0} Alat</Badge>
                  </div>
                </div>
                <h3 className="h5 fw-bold mb-1">Tagihan, Proforma &amp; Alat</h3>
                <p className="text-body-secondary small flex-grow-1">
                  Penggunaan alat bongkar muat, pembuatan Proforma otomatis, penerbitan Invoice, dan pencatatan pembayaran.
                </p>
                <Link to={`${voyageBasePath}/invoices`} className="btn btn-primary btn-sm w-100 fw-semibold">
                  Buka Tagihan &amp; Alat
                  <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                </Link>
              </Card.Body>
            </Card>
          </Col>
        </Row>
        </>
      )}

      {section === 'documents' && (
      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-transparent border-bottom py-3">
          <h3 className="h6 fw-semibold mb-0">Checklist Dokumen Kepelabuhanan &amp; Bea Cukai</h3>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive" tabIndex={0} role="region" aria-label="Checklist dokumen kapal">
            <Table hover className="align-middle mb-0">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Dokumen</th>
                  <th>No. &amp; Masa Berlaku</th>
                  <th>Status</th>
                  <th>Aksi Dokumen</th>
                </tr>
              </thead>
              <tbody>
                {documents?.map((doc) => {
                  const edit = docEdits[doc.id] || {};
                  return (
                    <tr key={doc.id}>
                      <td>
                        <code>{doc.code}</code>
                      </td>
                      <td>
                        <div className="fw-medium">{doc.name}</div>
                        <small className="text-body-secondary text-uppercase">{doc.category}</small>
                      </td>
                      <td className="small">
                        <div>
                          No: <strong>{doc.document_number || '-'}</strong>
                        </div>
                        <div className="text-body-secondary">Exp: {doc.expiry_date || '-'}</div>
                      </td>
                      <td>
                        <Badge bg={DOC_BADGE[doc.effective_status] || 'secondary'}>
                          {String(doc.effective_status).toUpperCase()}
                        </Badge>
                        {doc.verified_at && (
                          <div className="small text-body-secondary">Oleh {doc.verified_by_name}</div>
                        )}
                      </td>
                      <td>
                        {canUpdateDoc ? (
                          <div className="d-flex flex-wrap gap-1 align-items-center">
                            <Form.Control
                              size="sm"
                              placeholder="No. Dok"
                              value={edit.document_number || ''}
                              onChange={(e) =>
                                setDocEdits({
                                  ...docEdits,
                                  [doc.id]: { ...edit, document_number: e.target.value },
                                })
                              }
                              style={{ width: '120px' }}
                            />
                            <Form.Control
                              size="sm"
                              type="date"
                              value={edit.expiry_date || ''}
                              onChange={(e) =>
                                setDocEdits({
                                  ...docEdits,
                                  [doc.id]: { ...edit, expiry_date: e.target.value },
                                })
                              }
                              style={{ width: '135px' }}
                            />
                            <Form.Control
                              size="sm"
                              type="file"
                              onChange={(e) =>
                                setDocFiles({ ...docFiles, [doc.id]: e.target.files?.[0] })
                              }
                              style={{ width: '165px' }}
                            />
                            <Form.Select
                              size="sm"
                              value={edit.verification_status || 'uploaded'}
                              onChange={(e) =>
                                setDocEdits({
                                  ...docEdits,
                                  [doc.id]: { ...edit, verification_status: e.target.value },
                                })
                              }
                              style={{ width: '115px' }}
                            >
                              <option value="uploaded">Uploaded</option>
                              {canVerifyDoc && <option value="verified">Verified</option>}
                              {canVerifyDoc && <option value="rejected">Rejected</option>}
                            </Form.Select>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-primary"
                              onClick={() => handleSaveDoc(doc.id)}
                            >
                              Simpan
                            </Button>
                          </div>
                        ) : (
                          <span className="text-body-secondary small">Lihat saja</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>
      )}

      {section === 'manifests' && (
      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <h3 className="h6 fw-semibold mb-0">Manifest pada Voyage Ini</h3>
            <div className="d-flex flex-wrap gap-1">
              <Button
                type="button"
                size="sm"
                variant={manifestModeFilter === '' ? 'primary' : 'outline-secondary'}
                onClick={() => setManifestModeFilter('')}
              >
                Semua Profil
              </Button>
              <Button
                type="button"
                size="sm"
                variant={manifestModeFilter === 'packaged_default' ? 'primary' : 'outline-secondary'}
                onClick={() => setManifestModeFilter('packaged_default')}
              >
                Kargo Kemasan
              </Button>
              <Button
                type="button"
                size="sm"
                variant={manifestModeFilter === 'bulk' ? 'primary' : 'outline-secondary'}
                onClick={() => setManifestModeFilter('bulk')}
              >
                Jalur Curah
              </Button>
            </div>
          </div>
          {canCreateManifest && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => setShowAddManifest((v) => !v)}
            >
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Tambah Manifest
            </Button>
          )}
        </Card.Header>

        <Collapse in={showAddManifest}>
          <div className="border-bottom p-3 bg-body-tertiary">
            <form onSubmit={handleCreateManifest} className="row g-3">
              <Col md={4}>
                <Form.Label className="small fw-medium">Profil Muatan</Form.Label>
                <Form.Select
                  size="sm"
                  value={manifestForm.cargo_profile_id}
                  onChange={(e) => handleProfileChange(e.target.value)}
                  required
                >
                  {profiles?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium">Consignee</Form.Label>
                <Form.Select
                  size="sm"
                  value={manifestForm.consignee_id}
                  onChange={(e) => setManifestForm({ ...manifestForm, consignee_id: e.target.value })}
                  required
                >
                  {consignees?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium">Nomor B/L</Form.Label>
                <Form.Control
                  size="sm"
                  value={manifestForm.bl_number}
                  onChange={(e) => setManifestForm({ ...manifestForm, bl_number: e.target.value })}
                  required
                />
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium">Komoditas</Form.Label>
                <Form.Control
                  size="sm"
                  value={manifestForm.commodity_name}
                  onChange={(e) => setManifestForm({ ...manifestForm, commodity_name: e.target.value })}
                  required
                />
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium">Kategori / Judul WA</Form.Label>
                <Form.Control
                  size="sm"
                  value={manifestForm.cargo_category}
                  onChange={(e) => setManifestForm({ ...manifestForm, cargo_category: e.target.value })}
                  placeholder="TISSUE ROLL LOCAL"
                  required
                />
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium">
                  Referensi ({activeProfile?.ref_label || 'B/L'})
                </Form.Label>
                <Form.Control
                  size="sm"
                  value={manifestForm.reference_numbers}
                  onChange={(e) => setManifestForm({ ...manifestForm, reference_numbers: e.target.value })}
                  placeholder="64005148, 64006079"
                />
              </Col>
              <Col md={3}>
                <Form.Label className="small fw-medium">Target Qty Utama</Form.Label>
                <InputGroup size="sm">
                  <Form.Control
                    type="number"
                    step={activeProfile?.handling_mode === 'bulk' ? 'any' : '1'}
                    value={manifestForm.manifest_qty}
                    onChange={(e) => handleManifestQtyChange(e.target.value)}
                    required
                  />
                  <Form.Control
                    className="unit-input-auto"
                    htmlSize={Math.max(3, (manifestForm.unit_type || '').length + 1)}
                    value={manifestForm.unit_type}
                    onChange={(e) => setManifestForm({ ...manifestForm, unit_type: e.target.value })}
                    required
                  />
                </InputGroup>
              </Col>
              {activeProfile?.use_secondary_unit && (
                <Col md={3}>
                  <Form.Label className="small fw-medium">Target Qty Sekunder</Form.Label>
                  <InputGroup size="sm">
                    <Form.Control
                      type="number"
                      step="0.01"
                      value={manifestForm.manifest_secondary_qty}
                      onChange={(e) =>
                        setManifestForm({ ...manifestForm, manifest_secondary_qty: e.target.value })
                      }
                    />
                    <Form.Control
                      className="unit-input-auto"
                      htmlSize={Math.max(3, (manifestForm.secondary_unit_type || '').length + 1)}
                      value={manifestForm.secondary_unit_type}
                      onChange={(e) =>
                        setManifestForm({ ...manifestForm, secondary_unit_type: e.target.value })
                      }
                    />
                  </InputGroup>
                </Col>
              )}
              <Col md={2}>
                <Form.Label className="small fw-medium">Berat Kotor ({activeTonnageUnit})</Form.Label>
                <Form.Control
                  size="sm"
                  type="number"
                  step="any"
                  min="0"
                  value={manifestForm.manifest_gross_weight_mt}
                  onChange={(e) =>
                    setManifestForm({
                      ...manifestForm,
                      manifest_gross_weight_mt: e.target.value,
                      manifest_weight_mt: e.target.value || manifestForm.manifest_net_weight_mt || '0',
                    })
                  }
                />
                {Number(activeProfile?.default_gross_weight_mt || 0) > 0 && (
                  <Form.Text className="text-body-secondary">
                    Default: {formatQty(activeProfile.default_gross_weight_mt, 4)} {activeTonnageUnit}/{activeProfile.default_primary_unit}
                  </Form.Text>
                )}
              </Col>
              <Col md={2}>
                <Form.Label className="small fw-medium">Berat Bersih ({activeTonnageUnit})</Form.Label>
                <Form.Control
                  size="sm"
                  type="number"
                  step="any"
                  min="0"
                  value={manifestForm.manifest_net_weight_mt}
                  onChange={(e) =>
                    setManifestForm({
                      ...manifestForm,
                      manifest_net_weight_mt: e.target.value,
                      manifest_weight_mt: manifestForm.manifest_gross_weight_mt || e.target.value || '0',
                    })
                  }
                />
                {Number(activeProfile?.default_net_weight_mt || 0) > 0 && (
                  <Form.Text className="text-body-secondary">
                    Default: {formatQty(activeProfile.default_net_weight_mt, 4)} {activeTonnageUnit}/{activeProfile.default_primary_unit}
                  </Form.Text>
                )}
              </Col>
              {!isActivePulp && (
                <Col md={4}>
                  <Form.Label className="small fw-medium">
                    Daftar {activeProfile?.spec_label || 'Spesifikasi'} (pisah koma)
                  </Form.Label>
                  <Form.Control
                    size="sm"
                    value={manifestForm.specs_input}
                    onChange={(e) => setManifestForm({ ...manifestForm, specs_input: e.target.value })}
                    placeholder="FC 13.5 GSM, FC 14.4 GSM"
                  />
                </Col>
              )}
              <Col xs={12}>
                <Button type="submit" size="sm" variant="success">
                  Simpan Manifest
                </Button>
              </Col>
            </form>
          </div>
        </Collapse>

        <Card.Body className="p-0">
          <Table hover responsive className="align-middle mb-0">
            <thead>
              <tr>
                <th>B/L &amp; Komoditas</th>
                <th>Consignee</th>
                <th>Profil Muatan</th>
                <th>Target</th>
                <th>Terkirim / Realisasi</th>
                <th>Balance / Susut</th>
                <th className="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {(manifests ?? [])
                .filter(
                  (m) =>
                    !manifestModeFilter || m.cargo_profile?.handling_mode === manifestModeFilter,
                )
                .map((m) => {
                  const isBulk = m.cargo_profile?.handling_mode === 'bulk';
                  return (
                    <tr key={m.id}>
                      <td>
                        <div className="fw-semibold">{m.commodity_name}</div>
                        <small className="text-body-secondary">{m.bl_number}</small>
                      </td>
                      <td>{m.consignee?.name || '-'}</td>
                      <td>
                        <Badge bg={isBulk ? 'warning' : 'info'}>{m.cargo_profile?.code}</Badge>
                      </td>
                      <td>
                        {formatNumber(m.manifest_qty)} {m.unit_type}
                        {Number(m.manifest_gross_weight_mt || m.manifest_weight_mt) > 0 && (
                          <div className="small text-body-secondary">
                            Kotor: {formatQty(m.manifest_gross_weight_mt ?? m.manifest_weight_mt, 3)}{' '}
                            {getTonnageUnit(m.cargo_profile)}
                          </div>
                        )}
                        {Number(m.manifest_net_weight_mt) > 0 && (
                          <div className="small text-body-secondary">
                            Bersih: {formatQty(m.manifest_net_weight_mt, 3)} {getTonnageUnit(m.cargo_profile)}
                          </div>
                        )}
                      </td>
                      <td>
                        {isBulk && m.shrinkage
                          ? `${formatNumber(m.shrinkage.realized_mt, 3)} MT`
                          : `${formatNumber(m.delivered_qty)} ${m.unit_type}`}
                      </td>
                      <td>
                        {isBulk && m.shrinkage ? (
                          <Badge bg={m.shrinkage.is_alert ? 'danger' : 'success'}>
                            Susut {formatNumber(m.shrinkage.shrinkage_pct, 2)}%
                          </Badge>
                        ) : (
                          <span className="fw-semibold">
                            {formatNumber(m.balance_qty)} {m.unit_type}
                          </span>
                        )}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Link
                            to={`/vessels/${paramVesselId || voyage.vessel_id}/voyages/${voyage.id}/manifests/${m.id}`}
                            className="btn btn-sm btn-outline-info"
                            title="Detail Manifest"
                            aria-label={`Detail manifest ${m.bl_number}`}
                          >
                            <i className="bi bi-eye" aria-hidden="true" />
                          </Link>
                          {canCreateManifest && (
                            <>
                              <Link
                                to={`/vessels/${paramVesselId || voyage.vessel_id}/voyages/${voyage.id}/manifests/${m.id}/edit`}
                                className="btn btn-sm btn-outline-warning"
                                title="Edit Manifest"
                                aria-label={`Edit manifest ${m.bl_number}`}
                              >
                                <i className="bi bi-pencil-square" aria-hidden="true" />
                              </Link>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Manifest"
                                aria-label={`Hapus manifest ${m.bl_number}`}
                                onClick={() => setDeleteManifestTarget(m)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              {(manifests ?? []).filter(
                (m) =>
                  !manifestModeFilter || m.cargo_profile?.handling_mode === manifestModeFilter,
              ).length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-body-secondary py-3">
                    Belum ada manifest untuk filter ini.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
      )}

      {section === 'documents' && (
      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-transparent border-bottom py-3">
          <h3 className="h6 fw-semibold mb-0">Statement of Facts (SOF)</h3>
        </Card.Header>
            <Card.Body>
              {canRecordSof && (
                <form onSubmit={handleAddSof} className="row g-2 mb-3">
                  <Col sm={5}>
                    <Form.Control
                      size="sm"
                      type="datetime-local"
                      value={sofForm.event_time}
                      onChange={(e) => setSofForm({ ...sofForm, event_time: e.target.value })}
                      required
                    />
                  </Col>
                  <Col sm={4}>
                    <Form.Select
                      size="sm"
                      value={sofForm.event_category}
                      onChange={(e) => setSofForm({ ...sofForm, event_category: e.target.value })}
                    >
                      {['navigation', 'operation', 'weather_delay', 'equipment_delay', 'customs', 'other'].map(
                        (cat) => (
                          <option key={cat} value={cat}>
                            {cat.toUpperCase()}
                          </option>
                        ),
                      )}
                    </Form.Select>
                  </Col>
                  <Col sm={3}>
                    <Button type="submit" size="sm" variant="outline-primary" className="w-100">
                      Catat SOF
                    </Button>
                  </Col>
                  <Col xs={12}>
                    <Form.Control
                      size="sm"
                      placeholder="Deskripsi kejadian..."
                      value={sofForm.description}
                      onChange={(e) => setSofForm({ ...sofForm, description: e.target.value })}
                      required
                    />
                  </Col>
                </form>
              )}

              <ListGroup variant="flush" className="small">
                {sofList?.map((s) => (
                  <ListGroup.Item key={s.id} className="px-0">
                    <div className="d-flex justify-content-between">
                      <Badge bg="secondary">{String(s.event_category).toUpperCase()}</Badge>
                      <span className="text-body-secondary">{s.event_time} WIB</span>
                    </div>
                    <div className="mt-1">{s.description}</div>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </Card.Body>
          </Card>
      )}

      {section === 'invoices' && (
          <Card className="border-0 shadow-sm mb-4">
            <Card.Header className="bg-transparent border-bottom py-3">
              <h3 className="h6 fw-semibold mb-0">Penggunaan Alat Bongkar Muat</h3>
            </Card.Header>
            <Card.Body>
              {canRecordEquip && (
                <form onSubmit={handleAddEquip} className="row g-2 mb-3">
                  <Col sm={6}>
                    <Form.Select
                      size="sm"
                      value={eqForm.tariff_id}
                      onChange={(e) => setEqForm({ ...eqForm, tariff_id: e.target.value })}
                      required
                    >
                      {tariffs?.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.service_name} ({formatIdr(t.unit_price)}/{t.billing_unit})
                        </option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col sm={6}>
                    <Form.Control
                      size="sm"
                      placeholder="Nama unit alat"
                      value={eqForm.equipment_name}
                      onChange={(e) => setEqForm({ ...eqForm, equipment_name: e.target.value })}
                      required
                    />
                  </Col>
                  <Col sm={5}>
                    <Form.Control
                      size="sm"
                      type="datetime-local"
                      value={eqForm.start_time}
                      onChange={(e) => setEqForm({ ...eqForm, start_time: e.target.value })}
                      required
                    />
                  </Col>
                  <Col sm={4}>
                    <Form.Control
                      size="sm"
                      type="number"
                      step="0.01"
                      value={eqForm.duration_qty}
                      onChange={(e) => setEqForm({ ...eqForm, duration_qty: e.target.value })}
                      required
                    />
                  </Col>
                  <Col sm={3}>
                    <Button type="submit" size="sm" variant="outline-primary" className="w-100">
                      Simpan Alat
                    </Button>
                  </Col>
                </form>
              )}

              <ListGroup variant="flush" className="small">
                {equipList?.map((eq) => (
                  <ListGroup.Item
                    key={eq.id}
                    className="px-0 d-flex justify-content-between align-items-center"
                  >
                    <div>
                      <div className="fw-semibold">{eq.equipment_name}</div>
                      <div className="text-body-secondary">
                        Durasi: {eq.duration_qty} {eq.tariff?.billing_unit}
                      </div>
                    </div>
                    <Badge bg={eq.is_billed ? 'success' : 'warning'}>
                      {eq.is_billed ? 'Sudah Ditagih' : 'Belum Ditagih'}
                    </Badge>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </Card.Body>
          </Card>
      )}

      {section === 'invoices' && (
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
          <h3 className="h6 fw-semibold mb-0">Tagihan &amp; Proforma pada Voyage Ini</h3>
          <Badge bg="secondary">{data?.invoices?.length ?? 0} Tagihan</Badge>
        </Card.Header>
        <Card.Body className="p-0">
          <Table hover responsive className="align-middle mb-0">
            <thead>
              <tr>
                <th>No. Proforma / Invoice</th>
                <th>Ditagihkan Ke</th>
                <th>Status</th>
                <th className="text-end">Grand Total</th>
                <th className="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {data?.invoices?.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <div className="fw-semibold">{inv.invoice_number || inv.proforma_number}</div>
                    <small className="text-body-secondary">{inv.proforma_number}</small>
                  </td>
                  <td>{inv.bill_to_partner?.name || '-'}</td>
                  <td>
                    <Badge bg="secondary">{String(inv.status).toUpperCase()}</Badge>
                  </td>
                  <td className="text-end fw-semibold">{formatIdr(inv.grand_total)}</td>
                  <td className="text-end">
                    <div className="d-inline-flex gap-1">
                      <Link
                        to={`/invoices/${inv.id}`}
                        className="btn btn-sm btn-outline-info"
                        title="Detail Tagihan"
                        aria-label={`Detail ${inv.invoice_number || inv.proforma_number}`}
                      >
                        <i className="bi bi-eye" aria-hidden="true" />
                      </Link>
                      {canCreateInvoice && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline-danger"
                          title="Hapus Tagihan"
                          aria-label={`Hapus ${inv.invoice_number || inv.proforma_number}`}
                          onClick={() => setDeleteInvoiceTarget(inv)}
                        >
                          <i className="bi bi-trash" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {(!data?.invoices || data.invoices.length === 0) && (
                <tr>
                  <td colSpan={5} className="text-center text-body-secondary py-3">
                    Belum ada tagihan atau proforma untuk voyage ini.
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
      )}

      <ConfirmDeleteModal
        show={Boolean(deleteManifestTarget)}
        title="Hapus Manifest"
        itemName={
          deleteManifestTarget
            ? `${deleteManifestTarget.commodity_name} (${deleteManifestTarget.bl_number})`
            : ''
        }
        loading={deletingItem}
        onConfirm={async () => {
          if (!deleteManifestTarget) return;
          setDeletingItem(true);
          setErrorMsg('');
          try {
            await api.delete(`/manifests/${deleteManifestTarget.id}`);
            setDeleteManifestTarget(null);
            await loadVoyage();
          } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'Gagal menghapus manifest.');
            setDeleteManifestTarget(null);
          } finally {
            setDeletingItem(false);
          }
        }}
        onCancel={() => setDeleteManifestTarget(null)}
      />

      <ConfirmDeleteModal
        show={Boolean(deleteInvoiceTarget)}
        title="Hapus Tagihan"
        itemName={
          deleteInvoiceTarget
            ? deleteInvoiceTarget.invoice_number || deleteInvoiceTarget.proforma_number
            : ''
        }
        loading={deletingItem}
        onConfirm={async () => {
          if (!deleteInvoiceTarget) return;
          setDeletingItem(true);
          setErrorMsg('');
          try {
            await api.delete(`/invoices/${deleteInvoiceTarget.id}`);
            setDeleteInvoiceTarget(null);
            await loadVoyage();
          } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'Gagal menghapus tagihan.');
            setDeleteInvoiceTarget(null);
          } finally {
            setDeletingItem(false);
          }
        }}
        onCancel={() => setDeleteInvoiceTarget(null)}
      />
    </>
  );
}
