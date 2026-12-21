import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Spinner } from 'react-bootstrap';
import Table from '../../components/SortableTable';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { getRoleMeta, ROLES } from '../../utils/roleRedirect';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: ROLES.TALLY });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await api.get('/admin/users');
      setUsers(response.data?.data?.users ?? []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat daftar pengguna.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const response = await api.post('/admin/users', newUser);
      setNoticeMsg(response.data?.message || 'Pengguna baru dibuat.');
      setNewUser({ name: '', email: '', password: '', role: ROLES.TALLY });
      await loadUsers();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal membuat pengguna.');
    }
  };

  const handleToggleActive = async (targetUser) => {
    setTogglingId(targetUser.id);
    setErrorMsg('');
    setNoticeMsg('');
    try {
      const response = await api.patch(`/admin/users/${targetUser.id}/toggle-active`);
      const updated = response.data?.data?.user;
      if (updated) {
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      }
      setNoticeMsg(response.data?.message || 'Status pengguna diperbarui.');
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui status pengguna.');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <Card className="border-0 shadow-sm">
      <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h2 className="h5 fw-semibold mb-1">Manajemen Pengguna &amp; Status Aktif</h2>
          <p className="text-body-secondary small mb-0">
            Khusus Superadmin. Nonaktifkan akun untuk menguji pemutusan sesi otomatis oleh middleware{' '}
            <code>EnsureUserIsActive</code>.
          </p>
        </div>
        <Button type="button" variant="outline-secondary" size="sm" onClick={loadUsers} disabled={loading}>
          <i className="bi bi-arrow-clockwise me-1" aria-hidden="true" />
          Muat Ulang
        </Button>
      </Card.Header>
      <Card.Body>
        {errorMsg && (
          <Alert variant="danger" role="alert" className="py-2 small">
            {errorMsg}
          </Alert>
        )}

        <form onSubmit={handleCreateUser} className="row g-2 mb-4 pb-3 border-bottom">
          <Col md={3}>
            <Form.Control
              size="sm"
              placeholder="Nama lengkap"
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              required
            />
          </Col>
          <Col md={3}>
            <Form.Control
              size="sm"
              type="email"
              placeholder="Email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              required
            />
          </Col>
          <Col md={2}>
            <Form.Control
              size="sm"
              type="password"
              minLength={8}
              placeholder="Sandi (min 8)"
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              required
            />
          </Col>
          <Col md={2}>
            <Form.Select
              size="sm"
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
            >
              {Object.values(ROLES).map((r) => (
                <option key={r} value={r}>
                  {getRoleMeta(r).label}
                </option>
              ))}
            </Form.Select>
          </Col>
          <Col md={2}>
            <Button type="submit" size="sm" variant="primary" className="w-100">
              Tambah User
            </Button>
          </Col>
        </form>

        {loading ? (
          <div className="py-5 text-center">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : (
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th className="text-end">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const meta = getRoleMeta(u.role);
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id}>
                      <td className="fw-medium">{u.name}</td>
                      <td>
                        <code>{u.email}</code>
                      </td>
                      <td>
                        <Badge bg={meta.badge}>{meta.label}</Badge>
                      </td>
                      <td>
                        <Badge bg={u.is_active ? 'success' : 'danger'}>
                          {u.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="text-end">
                        <Button
                          type="button"
                          size="sm"
                          variant={u.is_active ? 'outline-danger' : 'outline-success'}
                          disabled={isSelf || togglingId === u.id}
                          onClick={() => handleToggleActive(u)}
                        >
                          {togglingId === u.id ? (
                            <Spinner animation="border" size="sm" />
                          ) : u.is_active ? (
                            'Nonaktifkan'
                          ) : (
                            'Aktifkan'
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
      </Card.Body>
    </Card>
  );
}
