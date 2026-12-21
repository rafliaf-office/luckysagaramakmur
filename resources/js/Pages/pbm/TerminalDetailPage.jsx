import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/roleRedirect';

export default function TerminalDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const canManage = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS]);

  const [terminal, setTerminal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    terminal_name: '',
    terminal_second_name: '',
    terminal_code: '',
    terminal_slug: '',
  });

  const loadTerminal = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/masters/terminals/${id}`);
      const t = res.data?.data?.terminal;
      setTerminal(t ?? null);
      if (t) {
        setForm({
          terminal_name: t.terminal_name || '',
          terminal_second_name: t.terminal_second_name || '',
          terminal_code: t.terminal_code || '',
          terminal_slug: t.terminal_slug || '',
        });
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat detail terminal.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTerminal();
  }, [loadTerminal]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setErrorMsg('');
    try {
      const res = await api.put(`/masters/terminals/${id}`, form);
      const updated = res.data?.data?.terminal;
      setTerminal(updated ?? terminal);
      setNotice('Data terminal berhasil diperbarui.');
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui terminal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setErrorMsg('');
    try {
      await api.delete(`/masters/terminals/${id}`);
      setShowDeleteModal(false);
      navigate('/masters/terminals');
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus terminal.');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!terminal) {
    return (
      <>
        <Alert variant="danger">{errorMsg || 'Terminal tidak ditemukan.'}</Alert>
        <BackButton fallbackTo="/masters/terminals" fallbackLabel="Kembali ke Terminal" />
      </>
    );
  }

  return (
    <Card className="border-0 shadow-sm w-100">
      <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <h2 className="h5 fw-bold mb-0">{terminal.terminal_name}</h2>
            <Badge bg="primary">{terminal.terminal_code}</Badge>
          </div>
          <div className="small text-body-secondary">
            ID: <code>#{terminal.terminal_id}</code> &middot; Slug: <code>{terminal.terminal_slug}</code>
          </div>
        </div>
        <BackButton fallbackTo="/masters/terminals" fallbackLabel="Kembali ke Terminal" />
      </Card.Header>

      <Card.Body className="p-4">

        <Row className="g-3 mb-4 pb-3 border-bottom small">
          <Col md={3}>
            <div className="text-body-secondary">Nama Terminal</div>
            <div className="fw-semibold fs-6">{terminal.terminal_name}</div>
          </Col>
          <Col md={3}>
            <div className="text-body-secondary">Nama Lengkap / Alias</div>
            <div className="fw-semibold fs-6">{terminal.terminal_second_name}</div>
          </Col>
          <Col md={3}>
            <div className="text-body-secondary">Kode Terminal</div>
            <div className="fw-semibold fs-6">
              <code>{terminal.terminal_code}</code>
            </div>
          </Col>
          <Col md={3}>
            <div className="text-body-secondary">Diperbarui</div>
            <div className="fw-semibold">{terminal.updated_at || terminal.created_at || '-'}</div>
          </Col>
        </Row>

        {canManage && (
          <form onSubmit={handleUpdate}>
            <h3 className="h6 fw-semibold mb-3">Edit Data Terminal</h3>
            <Row className="g-3">
              <Col md={3}>
                <Form.Label className="small fw-medium">
                  Kode Terminal <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={form.terminal_code}
                  onChange={(e) => setForm({ ...form, terminal_code: e.target.value })}
                  required
                />
              </Col>
              <Col md={3}>
                <Form.Label className="small fw-medium">
                  Nama Terminal <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={form.terminal_name}
                  onChange={(e) => setForm({ ...form, terminal_name: e.target.value })}
                  required
                />
              </Col>
              <Col md={3}>
                <Form.Label className="small fw-medium">Nama Lengkap / Kedua</Form.Label>
                <Form.Control
                  value={form.terminal_second_name}
                  onChange={(e) => setForm({ ...form, terminal_second_name: e.target.value })}
                />
              </Col>
              <Col md={3}>
                <Form.Label className="small fw-medium">Slug</Form.Label>
                <Form.Control
                  value={form.terminal_slug}
                  onChange={(e) => setForm({ ...form, terminal_slug: e.target.value })}
                />
              </Col>
            </Row>

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-4 pt-3 border-top">
              <Button
                type="button"
                variant="outline-danger"
                onClick={() => setShowDeleteModal(true)}
                disabled={deleting}
              >
                <i className="bi bi-trash me-1" aria-hidden="true" />
                Hapus Terminal
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                <i className="bi bi-check-lg me-1" aria-hidden="true" />
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </div>
          </form>
        )}
      </Card.Body>

      <ConfirmDeleteModal
        show={showDeleteModal}
        title="Hapus Terminal"
        itemName={terminal.terminal_name}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </Card>
  );
}
