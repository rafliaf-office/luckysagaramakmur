import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, ListGroup, Row, Spinner } from 'react-bootstrap';
import Table from '../../components/SortableTable';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/axios';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import { useAuth } from '../../context/AuthContext';
import { formatIdr, formatNumber, formatQty, getTonnageUnit } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

export default function MastersPage() {
  const { section } = useParams();
  const { hasRole } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [partnerForm, setPartnerForm] = useState({ code: '', name: '', partner_type: 'consignee' });
  const [vesselForm, setVesselForm] = useState({ imo_number: '', vessel_name: '', vessel_type: '' });
  const [editingTerminalId, setEditingTerminalId] = useState(null);
  const [deleteTargetTerminal, setDeleteTargetTerminal] = useState(null);
  const [deletingTerminal, setDeletingTerminal] = useState(false);
  const [terminalForm, setTerminalForm] = useState({
    terminal_code: '',
    terminal_name: '',
    terminal_second_name: '',
    terminal_slug: '',
  });
  const [editingVesselTypeId, setEditingVesselTypeId] = useState(null);
  const [deleteTargetVesselType, setDeleteTargetVesselType] = useState(null);
  const [deletingVesselType, setDeletingVesselType] = useState(false);
  const [vesselTypeForm, setVesselTypeForm] = useState({
    code: '',
    name: '',
  });
  const [editingTruckVendorId, setEditingTruckVendorId] = useState(null);
  const [deleteTargetTruckVendor, setDeleteTargetTruckVendor] = useState(null);
  const [deletingTruckVendor, setDeletingTruckVendor] = useState(false);
  const [truckVendorForm, setTruckVendorForm] = useState({
    code: '',
    name: '',
    pic_name: '',
    pic_phone: '',
    address: '',
    is_active: true,
  });
  const [editingCargoProfileId, setEditingCargoProfileId] = useState(null);
  const [deleteTargetCargoProfile, setDeleteTargetCargoProfile] = useState(null);
  const [deletingCargoProfile, setDeletingCargoProfile] = useState(false);
  const [cargoProfileForm, setCargoProfileForm] = useState({
    code: '',
    name: '',
    handling_mode: 'packaged_default',
    default_primary_unit: 'UNIT',
    default_gross_weight_mt: '',
    default_net_weight_mt: '',
    use_secondary_unit: false,
    default_secondary_unit: '',
    require_weighbridge: false,
    spec_label: 'Spesifikasi',
    ref_label: 'B/L',
    is_active: true,
  });
  const [editingConsigneeId, setEditingConsigneeId] = useState(null);
  const [deleteTargetConsignee, setDeleteTargetConsignee] = useState(null);
  const [deletingConsignee, setDeletingConsignee] = useState(false);
  const [consigneeForm, setConsigneeForm] = useState({
    code: '',
    name: '',
    npwp: '',
    pic_name: '',
    pic_phone: '',
    address: '',
    is_active: true,
  });

  const canCreateMaster = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS]);

  const loadMasters = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/masters');
      setData(res.data?.data ?? null);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat master data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMasters();
  }, [loadMasters]);

  const handleAddPartner = async (e) => {
    e.preventDefault();
    try {
      await api.post('/masters/partners', partnerForm);
      setPartnerForm({ code: '', name: '', partner_type: 'consignee' });
      setNotice('Partner ditambahkan.');
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menambah partner.');
    }
  };

  const handleAddVessel = async (e) => {
    e.preventDefault();
    try {
      await api.post('/masters/vessels', vesselForm);
      setVesselForm({ imo_number: '', vessel_name: '', vessel_type: '' });
      setNotice('Data kapal ditambahkan.');
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menambah kapal.');
    }
  };

  const resetTerminalForm = () => {
    setEditingTerminalId(null);
    setTerminalForm({
      terminal_code: '',
      terminal_name: '',
      terminal_second_name: '',
      terminal_slug: '',
    });
  };

  const handleSaveTerminal = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      if (editingTerminalId) {
        await api.put(`/masters/terminals/${editingTerminalId}`, terminalForm);
        setNotice('Terminal berhasil diperbarui.');
      } else {
        await api.post('/masters/terminals', terminalForm);
        setNotice('Terminal berhasil ditambahkan.');
      }
      resetTerminalForm();
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan data terminal.');
    }
  };

  const handleEditTerminal = (t) => {
    setEditingTerminalId(t.terminal_id);
    setTerminalForm({
      terminal_code: t.terminal_code || '',
      terminal_name: t.terminal_name || '',
      terminal_second_name: t.terminal_second_name || '',
      terminal_slug: t.terminal_slug || '',
    });
  };

  const handleConfirmDeleteTerminal = async () => {
    if (!deleteTargetTerminal) return;
    setDeletingTerminal(true);
    setNotice('');
    setErrorMsg('');
    try {
      await api.delete(`/masters/terminals/${deleteTargetTerminal.terminal_id}`);
      if (editingTerminalId === deleteTargetTerminal.terminal_id) {
        resetTerminalForm();
      }
      setDeleteTargetTerminal(null);
      setNotice('Terminal berhasil dihapus.');
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus terminal.');
    } finally {
      setDeletingTerminal(false);
    }
  };

  const resetVesselTypeForm = () => {
    setEditingVesselTypeId(null);
    setVesselTypeForm({ code: '', name: '' });
  };

  const handleSaveVesselType = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      if (editingVesselTypeId) {
        await api.put(`/masters/vessel-types/${editingVesselTypeId}`, vesselTypeForm);
        setNotice('Tipe kapal berhasil diperbarui.');
      } else {
        await api.post('/masters/vessel-types', vesselTypeForm);
        setNotice('Tipe kapal berhasil ditambahkan.');
      }
      resetVesselTypeForm();
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan tipe kapal.');
    }
  };

  const handleEditVesselType = (vt) => {
    setEditingVesselTypeId(vt.id);
    setVesselTypeForm({
      code: vt.code || '',
      name: vt.name || '',
    });
  };

  const handleConfirmDeleteVesselType = async () => {
    if (!deleteTargetVesselType) return;
    setDeletingVesselType(true);
    setNotice('');
    setErrorMsg('');
    try {
      await api.delete(`/masters/vessel-types/${deleteTargetVesselType.id}`);
      if (editingVesselTypeId === deleteTargetVesselType.id) {
        resetVesselTypeForm();
      }
      setDeleteTargetVesselType(null);
      setNotice('Tipe kapal berhasil dihapus.');
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus tipe kapal.');
      setDeleteTargetVesselType(null);
    } finally {
      setDeletingVesselType(false);
    }
  };

  const resetTruckVendorForm = () => {
    setEditingTruckVendorId(null);
    setTruckVendorForm({
      code: '',
      name: '',
      pic_name: '',
      pic_phone: '',
      address: '',
      is_active: true,
    });
  };

  const handleSaveTruckVendor = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      if (editingTruckVendorId) {
        await api.put(`/masters/truck-vendors/${editingTruckVendorId}`, truckVendorForm);
        setNotice('Vendor truk berhasil diperbarui.');
      } else {
        await api.post('/masters/truck-vendors', truckVendorForm);
        setNotice('Vendor truk berhasil ditambahkan.');
      }
      resetTruckVendorForm();
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan data vendor truk.');
    }
  };

  const handleEditTruckVendor = (vendor) => {
    setEditingTruckVendorId(vendor.id);
    setTruckVendorForm({
      code: vendor.code || '',
      name: vendor.name || '',
      pic_name: vendor.pic_name || '',
      pic_phone: vendor.pic_phone || '',
      address: vendor.address || '',
      is_active: vendor.is_active !== false,
    });
  };

  const handleConfirmDeleteTruckVendor = async () => {
    if (!deleteTargetTruckVendor) return;
    setDeletingTruckVendor(true);
    setNotice('');
    setErrorMsg('');
    try {
      await api.delete(`/masters/truck-vendors/${deleteTargetTruckVendor.id}`);
      if (editingTruckVendorId === deleteTargetTruckVendor.id) {
        resetTruckVendorForm();
      }
      setDeleteTargetTruckVendor(null);
      setNotice('Vendor truk berhasil dihapus.');
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus vendor truk.');
      setDeleteTargetTruckVendor(null);
    } finally {
      setDeletingTruckVendor(false);
    }
  };

  const resetCargoProfileForm = () => {
    setEditingCargoProfileId(null);
    setCargoProfileForm({
      code: '',
      name: '',
      handling_mode: 'packaged_default',
      default_primary_unit: 'UNIT',
      default_gross_weight_mt: '',
      default_net_weight_mt: '',
      use_secondary_unit: false,
      default_secondary_unit: '',
      require_weighbridge: false,
      spec_label: 'Spesifikasi',
      ref_label: 'B/L',
      is_active: true,
    });
  };

  const handleSaveCargoProfile = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      if (editingCargoProfileId) {
        await api.put(`/masters/cargo-profiles/${editingCargoProfileId}`, cargoProfileForm);
        setNotice('Profil muatan berhasil diperbarui.');
      } else {
        await api.post('/masters/cargo-profiles', cargoProfileForm);
        setNotice('Profil muatan berhasil ditambahkan.');
      }
      resetCargoProfileForm();
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan profil muatan.');
    }
  };

  const handleEditCargoProfile = (cp) => {
    setEditingCargoProfileId(cp.id);
    setCargoProfileForm({
      code: cp.code || '',
      name: cp.name || '',
      handling_mode: cp.handling_mode || 'packaged_default',
      default_primary_unit: cp.default_primary_unit || 'UNIT',
      default_gross_weight_mt:
        cp.default_gross_weight_mt !== null && cp.default_gross_weight_mt !== undefined
          ? String(cp.default_gross_weight_mt)
          : cp.default_weight_mt !== null && cp.default_weight_mt !== undefined
            ? String(cp.default_weight_mt)
            : '',
      default_net_weight_mt:
        cp.default_net_weight_mt !== null && cp.default_net_weight_mt !== undefined
          ? String(cp.default_net_weight_mt)
          : '',
      use_secondary_unit: Boolean(cp.use_secondary_unit),
      default_secondary_unit: cp.default_secondary_unit || '',
      require_weighbridge: Boolean(cp.require_weighbridge),
      spec_label: cp.spec_label || 'Spesifikasi',
      ref_label: cp.ref_label || 'B/L',
      is_active: cp.is_active !== false,
    });
  };

  const handleConfirmDeleteCargoProfile = async () => {
    if (!deleteTargetCargoProfile) return;
    setDeletingCargoProfile(true);
    setNotice('');
    setErrorMsg('');
    try {
      await api.delete(`/masters/cargo-profiles/${deleteTargetCargoProfile.id}`);
      if (editingCargoProfileId === deleteTargetCargoProfile.id) {
        resetCargoProfileForm();
      }
      setDeleteTargetCargoProfile(null);
      setNotice('Profil muatan berhasil dihapus.');
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus profil muatan.');
      setDeleteTargetCargoProfile(null);
    } finally {
      setDeletingCargoProfile(false);
    }
  };

  const resetConsigneeForm = () => {
    setEditingConsigneeId(null);
    setConsigneeForm({
      code: '',
      name: '',
      npwp: '',
      pic_name: '',
      pic_phone: '',
      address: '',
      is_active: true,
    });
  };

  const handleSaveConsignee = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      if (editingConsigneeId) {
        await api.put(`/masters/consignees/${editingConsigneeId}`, consigneeForm);
        setNotice('Consignee berhasil diperbarui.');
      } else {
        await api.post('/masters/consignees', consigneeForm);
        setNotice('Consignee berhasil ditambahkan.');
      }
      resetConsigneeForm();
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menyimpan data consignee.');
    }
  };

  const handleEditConsignee = (c) => {
    setEditingConsigneeId(c.id);
    setConsigneeForm({
      code: c.code || '',
      name: c.name || '',
      npwp: c.npwp || '',
      pic_name: c.pic_name || '',
      pic_phone: c.pic_phone || '',
      address: c.address || '',
      is_active: c.is_active !== false,
    });
  };

  const handleConfirmDeleteConsignee = async () => {
    if (!deleteTargetConsignee) return;
    setDeletingConsignee(true);
    setNotice('');
    setErrorMsg('');
    try {
      await api.delete(`/masters/consignees/${deleteTargetConsignee.id}`);
      if (editingConsigneeId === deleteTargetConsignee.id) {
        resetConsigneeForm();
      }
      setDeleteTargetConsignee(null);
      setNotice('Consignee berhasil dihapus.');
      await loadMasters();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus consignee.');
      setDeleteTargetConsignee(null);
    } finally {
      setDeletingConsignee(false);
    }
  };

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  const showSection = (key) => !section || section === key;

  return (
    <>

      <Row className="g-4">
        {showSection('cargo-profiles') && (
          <Col xs={12}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h2 className="h6 fw-semibold mb-0">Profil Muatan Dinamis (cargo_profiles)</h2>
                <Badge bg="secondary">{data?.cargo_profiles?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body>
                {canCreateMaster && (
                  <form onSubmit={handleSaveCargoProfile} className="row g-2 mb-3 pb-3 border-bottom align-items-end">
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">
                        Kode <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="TISSUE_ROLL"
                        value={cargoProfileForm.code}
                        onChange={(e) => setCargoProfileForm({ ...cargoProfileForm, code: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="small fw-medium mb-1">
                        Nama Profil <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="Tissue Roll Local"
                        value={cargoProfileForm.name}
                        onChange={(e) => setCargoProfileForm({ ...cargoProfileForm, name: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">
                        Mode <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        size="sm"
                        value={cargoProfileForm.handling_mode}
                        onChange={(e) => setCargoProfileForm({ ...cargoProfileForm, handling_mode: e.target.value })}
                        required
                      >
                        <option value="packaged_default">packaged_default</option>
                        <option value="container">container</option>
                        <option value="bulk">bulk</option>
                      </Form.Select>
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">
                        Satuan Utama <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="SB / MT / UNIT"
                        value={cargoProfileForm.default_primary_unit}
                        onChange={(e) =>
                          setCargoProfileForm({ ...cargoProfileForm, default_primary_unit: e.target.value })
                        }
                        required
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">Berat Kotor / Satuan (MT)</Form.Label>
                      <Form.Control
                        size="sm"
                        type="number"
                        step="any"
                        min="0"
                        placeholder="Contoh: 1.35"
                        value={cargoProfileForm.default_gross_weight_mt}
                        onChange={(e) =>
                          setCargoProfileForm({ ...cargoProfileForm, default_gross_weight_mt: e.target.value })
                        }
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">Berat Bersih / Satuan (MT)</Form.Label>
                      <Form.Control
                        size="sm"
                        type="number"
                        step="any"
                        min="0"
                        placeholder="Contoh: 1.308"
                        value={cargoProfileForm.default_net_weight_mt}
                        onChange={(e) =>
                          setCargoProfileForm({ ...cargoProfileForm, default_net_weight_mt: e.target.value })
                        }
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">Satuan Sekunder</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="ROLL / BOX"
                        disabled={!cargoProfileForm.use_secondary_unit}
                        value={cargoProfileForm.default_secondary_unit}
                        onChange={(e) =>
                          setCargoProfileForm({ ...cargoProfileForm, default_secondary_unit: e.target.value })
                        }
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">
                        Label Spec <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="GSM / Grade"
                        value={cargoProfileForm.spec_label}
                        onChange={(e) => setCargoProfileForm({ ...cargoProfileForm, spec_label: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">
                        Label Ref <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="NOMAT / B/L"
                        value={cargoProfileForm.ref_label}
                        onChange={(e) => setCargoProfileForm({ ...cargoProfileForm, ref_label: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={5} className="d-flex flex-wrap gap-3 align-items-center pb-1">
                      <Form.Check
                        type="switch"
                        id="cp-use-secondary-switch"
                        label="Satuan Sekunder"
                        checked={cargoProfileForm.use_secondary_unit}
                        onChange={(e) =>
                          setCargoProfileForm({ ...cargoProfileForm, use_secondary_unit: e.target.checked })
                        }
                      />
                      <Form.Check
                        type="switch"
                        id="cp-weighbridge-switch"
                        label="Wajib Weighbridge"
                        checked={cargoProfileForm.require_weighbridge}
                        onChange={(e) =>
                          setCargoProfileForm({ ...cargoProfileForm, require_weighbridge: e.target.checked })
                        }
                      />
                      <Form.Check
                        type="switch"
                        id="cp-active-switch"
                        label={cargoProfileForm.is_active ? 'Aktif' : 'Nonaktif'}
                        checked={cargoProfileForm.is_active}
                        onChange={(e) => setCargoProfileForm({ ...cargoProfileForm, is_active: e.target.checked })}
                      />
                    </Col>
                    <Col md={3} className="ms-auto d-flex gap-1 justify-content-end">
                      <Button
                        type="submit"
                        size="sm"
                        variant={editingCargoProfileId ? 'warning' : 'primary'}
                        className="flex-grow-1"
                      >
                        {editingCargoProfileId ? 'Simpan Perubahan' : 'Tambah Profil'}
                      </Button>
                      {editingCargoProfileId && (
                        <Button type="button" size="sm" variant="outline-secondary" onClick={resetCargoProfileForm}>
                          Batal
                        </Button>
                      )}
                    </Col>
                  </form>
                )}

                <Table hover responsive className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama Profil</th>
                      <th>Mode</th>
                      <th>Satuan Utama</th>
                      <th>Tonase / Satuan</th>
                      <th>Satuan Sekunder</th>
                      <th>Weighbridge</th>
                      <th>Label Spec / Ref</th>
                      <th>Status</th>
                      <th className="text-end">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.cargo_profiles?.map((cp) => (
                      <tr key={cp.id}>
                        <td>
                          <code>{cp.code}</code>
                        </td>
                        <td className="fw-medium">{cp.name}</td>
                        <td>
                          <Badge bg={cp.handling_mode === 'bulk' ? 'warning' : 'info'}>
                            {cp.handling_mode}
                          </Badge>
                        </td>
                        <td>{cp.default_primary_unit}</td>
                        <td className="small">
                          {cp.default_gross_weight_mt || cp.default_net_weight_mt ? (
                            <>
                              {cp.default_gross_weight_mt ? (
                                <div>
                                  Kotor: <strong>{formatQty(cp.default_gross_weight_mt, 4)}</strong> {getTonnageUnit(cp)}/{cp.default_primary_unit}
                                </div>
                              ) : null}
                              {cp.default_net_weight_mt ? (
                                <div className="text-body-secondary">
                                  Bersih: <strong>{formatQty(cp.default_net_weight_mt, 4)}</strong> {getTonnageUnit(cp)}/{cp.default_primary_unit}
                                </div>
                              ) : null}
                            </>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td>{cp.use_secondary_unit ? cp.default_secondary_unit || '-' : 'Nonaktif'}</td>
                        <td>
                          <Badge bg={cp.require_weighbridge ? 'primary' : 'secondary'}>
                            {cp.require_weighbridge ? 'Wajib' : 'Opsional'}
                          </Badge>
                        </td>
                        <td className="small">
                          {cp.spec_label} / {cp.ref_label}
                        </td>
                        <td>
                          <Badge bg={cp.is_active ? 'success' : 'secondary'}>
                            {cp.is_active ? 'AKTIF' : 'NONAKTIF'}
                          </Badge>
                        </td>
                        <td className="text-end">
                          {canCreateMaster && (
                            <div className="d-inline-flex gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-warning"
                                title="Edit Profil Muatan"
                                aria-label={`Edit ${cp.name}`}
                                onClick={() => handleEditCargoProfile(cp)}
                              >
                                <i className="bi bi-pencil-square" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Profil Muatan"
                                aria-label={`Hapus ${cp.name}`}
                                onClick={() => setDeleteTargetCargoProfile(cp)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {(!data?.cargo_profiles || data.cargo_profiles.length === 0) && (
                      <tr>
                        <td colSpan={10} className="text-center text-body-secondary py-4">
                          Belum ada data profil muatan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}

        {showSection('partners') && (
          <Col lg={section === 'partners' ? 12 : 6}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h3 className="h6 fw-semibold mb-0">Partner &amp; Agen (partners)</h3>
                <Badge bg="secondary">{data?.partners?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body>
                {canCreateMaster && (
                  <form onSubmit={handleAddPartner} className="row g-2 mb-3 pb-3 border-bottom">
                    <Col md={3}>
                      <Form.Control
                        size="sm"
                        placeholder="Kode"
                        value={partnerForm.code}
                        onChange={(e) => setPartnerForm({ ...partnerForm, code: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={4}>
                      <Form.Control
                        size="sm"
                        placeholder="Nama PT"
                        value={partnerForm.name}
                        onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Select
                        size="sm"
                        value={partnerForm.partner_type}
                        onChange={(e) => setPartnerForm({ ...partnerForm, partner_type: e.target.value })}
                      >
                        {['shipping_line', 'agent', 'consignee', 'shipper', 'transporter'].map((pt) => (
                          <option key={pt} value={pt}>
                            {pt}
                          </option>
                        ))}
                      </Form.Select>
                    </Col>
                    <Col md={2}>
                      <Button type="submit" size="sm" variant="primary" className="w-100">
                        Tambah
                      </Button>
                    </Col>
                  </form>
                )}
                <ListGroup variant="flush" className="small">
                  {data?.partners?.map((p) => (
                    <ListGroup.Item key={p.id} className="px-0 d-flex justify-content-between align-items-center">
                      <span>
                        <strong>{p.name}</strong> (<code>{p.code}</code>)
                        {p.pic_name && <span className="text-body-secondary ms-2">&middot; PIC: {p.pic_name}</span>}
                      </span>
                      <Badge bg="secondary">{p.partner_type}</Badge>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </Card.Body>
            </Card>
          </Col>
        )}

        {showSection('vessels') && (
          <Col lg={section === 'vessels' ? 12 : 6}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h3 className="h6 fw-semibold mb-0">Data Kapal (vessels)</h3>
                <Badge bg="secondary">{data?.vessels?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body>
                {canCreateMaster && (
                  <form onSubmit={handleAddVessel} className="row g-2 mb-3 pb-3 border-bottom">
                    <Col md={3}>
                      <Form.Control
                        size="sm"
                        placeholder="IMO"
                        value={vesselForm.imo_number}
                        onChange={(e) => setVesselForm({ ...vesselForm, imo_number: e.target.value })}
                      />
                    </Col>
                    <Col md={4}>
                      <Form.Control
                        size="sm"
                        placeholder="Nama Kapal"
                        value={vesselForm.vessel_name}
                        onChange={(e) => setVesselForm({ ...vesselForm, vessel_name: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Control
                        size="sm"
                        placeholder="Tipe Kapal"
                        value={vesselForm.vessel_type}
                        onChange={(e) => setVesselForm({ ...vesselForm, vessel_type: e.target.value })}
                      />
                    </Col>
                    <Col md={2}>
                      <Button type="submit" size="sm" variant="primary" className="w-100">
                        Tambah
                      </Button>
                    </Col>
                  </form>
                )}

                <Table hover responsive size="sm" className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Nama Kapal</th>
                      <th>IMO</th>
                      <th>Call Sign</th>
                      <th>Bendera</th>
                      <th>Tipe</th>
                      <th className="text-end">GT / DWT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.vessels?.map((v) => (
                      <tr key={v.id}>
                        <td className="fw-semibold">{v.vessel_name}</td>
                        <td><code>{v.imo_number || '-'}</code></td>
                        <td>{v.call_sign || '-'}</td>
                        <td>{v.flag || '-'}</td>
                        <td>{typeof v.vessel_type === 'object' ? v.vessel_type?.name || '-' : v.vessel_type || '-'}</td>
                        <td className="text-end small">
                          {formatNumber(v.gross_tonnage)} / {formatNumber(v.dwt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}

        {showSection('document-types') && (
          <Col lg={section === 'document-types' ? 12 : 6}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h3 className="h6 fw-semibold mb-0">Jenis Dokumen Kepelabuhanan (document_types)</h3>
                <Badge bg="secondary">{data?.document_types?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body className="p-0">
                <Table hover responsive className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama Dokumen</th>
                      <th>Kategori</th>
                      <th>Sifat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.document_types?.map((dt) => (
                      <tr key={dt.id}>
                        <td><code>{dt.code}</code></td>
                        <td className="fw-medium">{dt.name}</td>
                        <td><Badge bg="info">{dt.category}</Badge></td>
                        <td>
                          <Badge bg={dt.is_mandatory ? 'danger' : 'secondary'}>
                            {dt.is_mandatory ? 'Wajib' : 'Opsional'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}

        {showSection('tariffs') && (
          <Col lg={section === 'tariffs' ? 12 : 6}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h3 className="h6 fw-semibold mb-0">Tarif Jasa PBM (service_tariffs)</h3>
                <Badge bg="secondary">{data?.tariffs?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body className="p-0">
                <Table hover responsive className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama Layanan</th>
                      <th>Kategori Muatan</th>
                      <th>Satuan</th>
                      <th className="text-end">Harga Satuan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.tariffs?.map((t) => (
                      <tr key={t.id}>
                        <td><code>{t.service_code}</code></td>
                        <td className="fw-medium">{t.service_name}</td>
                        <td className="small text-body-secondary">{t.cargo_category || 'Umum'}</td>
                        <td><Badge bg="secondary">{t.billing_unit}</Badge></td>
                        <td className="text-end fw-semibold">
                          {formatIdr(t.unit_price)}/{t.billing_unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}

        {showSection('terminals') && (
          <Col xs={12}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h3 className="h6 fw-semibold mb-0">Master Data Terminal (terminal)</h3>
                <Badge bg="secondary">{data?.terminals?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body>
                {canCreateMaster && (
                  <form onSubmit={handleSaveTerminal} className="row g-2 mb-3 pb-3 border-bottom align-items-end">
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">Kode</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="JMR"
                        value={terminalForm.terminal_code}
                        onChange={(e) => setTerminalForm({ ...terminalForm, terminal_code: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="small fw-medium mb-1">Nama Terminal</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="Jamrud"
                        value={terminalForm.terminal_name}
                        onChange={(e) => setTerminalForm({ ...terminalForm, terminal_name: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="small fw-medium mb-1">Nama Lengkap / Alias</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="Terminal Jamrud"
                        value={terminalForm.terminal_second_name}
                        onChange={(e) =>
                          setTerminalForm({ ...terminalForm, terminal_second_name: e.target.value })
                        }
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">Slug (opsional)</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="jamrud"
                        value={terminalForm.terminal_slug}
                        onChange={(e) => setTerminalForm({ ...terminalForm, terminal_slug: e.target.value })}
                      />
                    </Col>
                    <Col md={2} className="d-flex gap-1">
                      <Button type="submit" size="sm" variant={editingTerminalId ? 'warning' : 'primary'} className="flex-grow-1">
                        {editingTerminalId ? 'Update' : 'Tambah'}
                      </Button>
                      {editingTerminalId && (
                        <Button type="button" size="sm" variant="outline-secondary" onClick={resetTerminalForm}>
                          Batal
                        </Button>
                      )}
                    </Col>
                  </form>
                )}

                <Table hover responsive className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Kode</th>
                      <th>Nama Terminal</th>
                      <th>Nama Lengkap</th>
                      <th>Slug</th>
                      <th className="text-end">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.terminals?.map((t) => (
                      <tr key={t.terminal_id}>
                        <td><code>#{t.terminal_id}</code></td>
                        <td><Badge bg="primary">{t.terminal_code}</Badge></td>
                        <td className="fw-semibold">{t.terminal_name}</td>
                        <td>{t.terminal_second_name}</td>
                        <td><code>{t.terminal_slug}</code></td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <Link
                              to={`/masters/terminals/${t.terminal_id}`}
                              className="btn btn-sm btn-outline-info"
                              title="Detail Terminal"
                              aria-label={`Detail ${t.terminal_name}`}
                            >
                              <i className="bi bi-eye" aria-hidden="true" />
                            </Link>
                            {canCreateMaster && (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline-warning"
                                  title="Edit Terminal"
                                  aria-label={`Edit ${t.terminal_name}`}
                                  onClick={() => handleEditTerminal(t)}
                                >
                                  <i className="bi bi-pencil-square" aria-hidden="true" />
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline-danger"
                                  title="Hapus Terminal"
                                  aria-label={`Hapus ${t.terminal_name}`}
                                  onClick={() => setDeleteTargetTerminal(t)}
                                >
                                  <i className="bi bi-trash" aria-hidden="true" />
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!data?.terminals || data.terminals.length === 0) && (
                      <tr>
                        <td colSpan={6} className="text-center text-body-secondary py-4">
                          Belum ada data terminal.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}
        {showSection('vessel-types') && (
          <Col xs={12}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h3 className="h6 fw-semibold mb-0">Master Data Tipe Kapal (vessels_type)</h3>
                <Badge bg="secondary">{data?.vessel_types?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body>
                {canCreateMaster && (
                  <form onSubmit={handleSaveVesselType} className="row g-2 mb-3 pb-3 border-bottom align-items-end">
                    <Col md={4}>
                      <Form.Label className="small fw-medium mb-1">Kode (opsional)</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="GENERAL_CARGO"
                        value={vesselTypeForm.code}
                        onChange={(e) => setVesselTypeForm({ ...vesselTypeForm, code: e.target.value })}
                      />
                    </Col>
                    <Col md={6}>
                      <Form.Label className="small fw-medium mb-1">
                        Nama Tipe Kapal <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="General Cargo"
                        value={vesselTypeForm.name}
                        onChange={(e) => setVesselTypeForm({ ...vesselTypeForm, name: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={2} className="d-flex gap-1">
                      <Button
                        type="submit"
                        size="sm"
                        variant={editingVesselTypeId ? 'warning' : 'primary'}
                        className="flex-grow-1"
                      >
                        {editingVesselTypeId ? 'Update' : 'Tambah'}
                      </Button>
                      {editingVesselTypeId && (
                        <Button type="button" size="sm" variant="outline-secondary" onClick={resetVesselTypeForm}>
                          Batal
                        </Button>
                      )}
                    </Col>
                  </form>
                )}

                <Table hover responsive className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Kode</th>
                      <th>Nama Tipe Kapal</th>
                      <th>Jumlah Kapal</th>
                      <th className="text-end">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.vessel_types?.map((vt) => (
                      <tr key={vt.id}>
                        <td><code>#{vt.id}</code></td>
                        <td><Badge bg="primary">{vt.code}</Badge></td>
                        <td className="fw-semibold">{vt.name}</td>
                        <td>
                          <Badge bg="secondary">{vt.vessels_count ?? 0} Kapal</Badge>
                        </td>
                        <td className="text-end">
                          {canCreateMaster && (
                            <div className="d-inline-flex gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-warning"
                                title="Edit Tipe Kapal"
                                aria-label={`Edit ${vt.name}`}
                                onClick={() => handleEditVesselType(vt)}
                              >
                                <i className="bi bi-pencil-square" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Tipe Kapal"
                                aria-label={`Hapus ${vt.name}`}
                                onClick={() => setDeleteTargetVesselType(vt)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {(!data?.vessel_types || data.vessel_types.length === 0) && (
                      <tr>
                        <td colSpan={5} className="text-center text-body-secondary py-4">
                          Belum ada data tipe kapal.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}

        {showSection('truck-vendors') && (
          <Col xs={12}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h3 className="h6 fw-semibold mb-0">Master Data Vendor Truk (truck_vendors)</h3>
                <Badge bg="secondary">{data?.truck_vendors?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body>
                {canCreateMaster && (
                  <form onSubmit={handleSaveTruckVendor} className="row g-2 mb-3 pb-3 border-bottom align-items-end">
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">
                        Kode <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="PPJK"
                        value={truckVendorForm.code}
                        onChange={(e) => setTruckVendorForm({ ...truckVendorForm, code: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="small fw-medium mb-1">
                        Nama Vendor Truk <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="PPJK Logistik Mandiri"
                        value={truckVendorForm.name}
                        onChange={(e) => setTruckVendorForm({ ...truckVendorForm, name: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">Nama PIC</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="Opsional"
                        value={truckVendorForm.pic_name}
                        onChange={(e) => setTruckVendorForm({ ...truckVendorForm, pic_name: e.target.value })}
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">No. HP PIC</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="0812..."
                        value={truckVendorForm.pic_phone}
                        onChange={(e) => setTruckVendorForm({ ...truckVendorForm, pic_phone: e.target.value })}
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="small fw-medium mb-1">Alamat</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="Alamat vendor (opsional)"
                        value={truckVendorForm.address}
                        onChange={(e) => setTruckVendorForm({ ...truckVendorForm, address: e.target.value })}
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Check
                        type="switch"
                        id="truck-vendor-active-switch"
                        label={truckVendorForm.is_active ? 'Aktif' : 'Nonaktif'}
                        checked={truckVendorForm.is_active}
                        onChange={(e) => setTruckVendorForm({ ...truckVendorForm, is_active: e.target.checked })}
                      />
                    </Col>
                    <Col md={3} className="ms-auto d-flex gap-1 justify-content-end">
                      <Button
                        type="submit"
                        size="sm"
                        variant={editingTruckVendorId ? 'warning' : 'primary'}
                        className="flex-grow-1"
                      >
                        {editingTruckVendorId ? 'Simpan Perubahan' : 'Tambah Vendor'}
                      </Button>
                      {editingTruckVendorId && (
                        <Button type="button" size="sm" variant="outline-secondary" onClick={resetTruckVendorForm}>
                          Batal
                        </Button>
                      )}
                    </Col>
                  </form>
                )}

                <Table hover responsive className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama Vendor Truk</th>
                      <th>PIC &amp; Kontak</th>
                      <th>Alamat</th>
                      <th>Status</th>
                      <th className="text-end">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.truck_vendors?.map((vendor) => (
                      <tr key={vendor.id}>
                        <td>
                          <Badge bg="primary">{vendor.code}</Badge>
                        </td>
                        <td className="fw-semibold">{vendor.name}</td>
                        <td className="small">
                          <div>{vendor.pic_name || '-'}</div>
                          {vendor.pic_phone && <div className="text-body-secondary">{vendor.pic_phone}</div>}
                        </td>
                        <td className="small text-body-secondary">{vendor.address || '-'}</td>
                        <td>
                          <Badge bg={vendor.is_active ? 'success' : 'secondary'}>
                            {vendor.is_active ? 'AKTIF' : 'NONAKTIF'}
                          </Badge>
                        </td>
                        <td className="text-end">
                          {canCreateMaster && (
                            <div className="d-inline-flex gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-warning"
                                title="Edit Vendor Truk"
                                aria-label={`Edit ${vendor.name}`}
                                onClick={() => handleEditTruckVendor(vendor)}
                              >
                                <i className="bi bi-pencil-square" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Vendor Truk"
                                aria-label={`Hapus ${vendor.name}`}
                                onClick={() => setDeleteTargetTruckVendor(vendor)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {(!data?.truck_vendors || data.truck_vendors.length === 0) && (
                      <tr>
                        <td colSpan={6} className="text-center text-body-secondary py-4">
                          Belum ada data vendor truk.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}

        {showSection('consignees') && (
          <Col xs={12}>
            <Card className="border-0 shadow-sm">
              <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
                <h3 className="h6 fw-semibold mb-0">Master Data Consignee (consignees)</h3>
                <Badge bg="secondary">{data?.consignees?.length ?? 0} Data</Badge>
              </Card.Header>
              <Card.Body>
                {canCreateMaster && (
                  <form onSubmit={handleSaveConsignee} className="row g-2 mb-3 pb-3 border-bottom align-items-end">
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">
                        Kode <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="UNV"
                        value={consigneeForm.code}
                        onChange={(e) => setConsigneeForm({ ...consigneeForm, code: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="small fw-medium mb-1">
                        Nama Consignee <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="PT. THE UNIVENUS"
                        value={consigneeForm.name}
                        onChange={(e) => setConsigneeForm({ ...consigneeForm, name: e.target.value })}
                        required
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">NPWP</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="Opsional"
                        value={consigneeForm.npwp}
                        onChange={(e) => setConsigneeForm({ ...consigneeForm, npwp: e.target.value })}
                      />
                    </Col>
                    <Col md={2}>
                      <Form.Label className="small fw-medium mb-1">Nama PIC</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="Opsional"
                        value={consigneeForm.pic_name}
                        onChange={(e) => setConsigneeForm({ ...consigneeForm, pic_name: e.target.value })}
                      />
                    </Col>
                    <Col md={3}>
                      <Form.Label className="small fw-medium mb-1">No. HP PIC</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="0812..."
                        value={consigneeForm.pic_phone}
                        onChange={(e) => setConsigneeForm({ ...consigneeForm, pic_phone: e.target.value })}
                      />
                    </Col>
                    <Col md={7}>
                      <Form.Label className="small fw-medium mb-1">Alamat</Form.Label>
                      <Form.Control
                        size="sm"
                        placeholder="Alamat consignee (opsional)"
                        value={consigneeForm.address}
                        onChange={(e) => setConsigneeForm({ ...consigneeForm, address: e.target.value })}
                      />
                    </Col>
                    <Col md={2} className="pb-1">
                      <Form.Check
                        type="switch"
                        id="consignee-active-switch"
                        label={consigneeForm.is_active ? 'Aktif' : 'Nonaktif'}
                        checked={consigneeForm.is_active}
                        onChange={(e) => setConsigneeForm({ ...consigneeForm, is_active: e.target.checked })}
                      />
                    </Col>
                    <Col md={3} className="ms-auto d-flex gap-1 justify-content-end">
                      <Button
                        type="submit"
                        size="sm"
                        variant={editingConsigneeId ? 'warning' : 'primary'}
                        className="flex-grow-1"
                      >
                        {editingConsigneeId ? 'Simpan Perubahan' : 'Tambah Consignee'}
                      </Button>
                      {editingConsigneeId && (
                        <Button type="button" size="sm" variant="outline-secondary" onClick={resetConsigneeForm}>
                          Batal
                        </Button>
                      )}
                    </Col>
                  </form>
                )}

                <Table hover responsive className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Kode</th>
                      <th>Nama Consignee</th>
                      <th>NPWP</th>
                      <th>PIC &amp; Kontak</th>
                      <th>Alamat</th>
                      <th>Status</th>
                      <th className="text-end">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.consignees?.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <Badge bg="primary">{c.code}</Badge>
                        </td>
                        <td className="fw-semibold">{c.name}</td>
                        <td className="small">
                          <code>{c.npwp || '-'}</code>
                        </td>
                        <td className="small">
                          <div>{c.pic_name || '-'}</div>
                          {c.pic_phone && <div className="text-body-secondary">{c.pic_phone}</div>}
                        </td>
                        <td className="small text-body-secondary">{c.address || '-'}</td>
                        <td>
                          <Badge bg={c.is_active ? 'success' : 'secondary'}>
                            {c.is_active ? 'AKTIF' : 'NONAKTIF'}
                          </Badge>
                        </td>
                        <td className="text-end">
                          {canCreateMaster && (
                            <div className="d-inline-flex gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-warning"
                                title="Edit Consignee"
                                aria-label={`Edit ${c.name}`}
                                onClick={() => handleEditConsignee(c)}
                              >
                                <i className="bi bi-pencil-square" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Consignee"
                                aria-label={`Hapus ${c.name}`}
                                onClick={() => setDeleteTargetConsignee(c)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                    {(!data?.consignees || data.consignees.length === 0) && (
                      <tr>
                        <td colSpan={7} className="text-center text-body-secondary py-4">
                          Belum ada data consignee.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </Col>
        )}
      </Row>

      <ConfirmDeleteModal
        show={Boolean(deleteTargetTerminal)}
        title="Hapus Terminal"
        itemName={deleteTargetTerminal?.terminal_name}
        loading={deletingTerminal}
        onConfirm={handleConfirmDeleteTerminal}
        onCancel={() => setDeleteTargetTerminal(null)}
      />

      <ConfirmDeleteModal
        show={Boolean(deleteTargetVesselType)}
        title="Hapus Tipe Kapal"
        itemName={deleteTargetVesselType?.name}
        loading={deletingVesselType}
        onConfirm={handleConfirmDeleteVesselType}
        onCancel={() => setDeleteTargetVesselType(null)}
      />

      <ConfirmDeleteModal
        show={Boolean(deleteTargetTruckVendor)}
        title="Hapus Vendor Truk"
        itemName={deleteTargetTruckVendor?.name}
        loading={deletingTruckVendor}
        onConfirm={handleConfirmDeleteTruckVendor}
        onCancel={() => setDeleteTargetTruckVendor(null)}
      />

      <ConfirmDeleteModal
        show={Boolean(deleteTargetCargoProfile)}
        title="Hapus Profil Muatan"
        itemName={deleteTargetCargoProfile?.name}
        loading={deletingCargoProfile}
        onConfirm={handleConfirmDeleteCargoProfile}
        onCancel={() => setDeleteTargetCargoProfile(null)}
      />

      <ConfirmDeleteModal
        show={Boolean(deleteTargetConsignee)}
        title="Hapus Consignee"
        itemName={deleteTargetConsignee?.name}
        loading={deletingConsignee}
        onConfirm={handleConfirmDeleteConsignee}
        onCancel={() => setDeleteTargetConsignee(null)}
      />
    </>
  );
}
