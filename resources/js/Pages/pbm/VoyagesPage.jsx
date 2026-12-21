import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Card, Form, ProgressBar, Spinner } from 'react-bootstrap';
import Table from '../../components/SortableTable';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/roleRedirect';

export default function VoyagesPage() {
  const { hasRole } = useAuth();

  const [voyages, setVoyages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const canCreate = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS]);

  const loadVoyages = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/voyages', {
        params: {
          q: search || undefined,
          status: statusFilter || undefined,
        },
      });
      const d = res.data?.data ?? {};
      setVoyages(d.voyages ?? []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat kunjungan kapal.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadVoyages();
  }, [loadVoyages]);

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex flex-wrap gap-2">
          <Form.Control
            size="sm"
            type="search"
            placeholder="Cari kapal / voyage..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '220px' }}
          />
          <Form.Select
            size="sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: '170px' }}
          >
            <option value="">Semua Status</option>
            {['scheduled', 'anchored', 'berthed', 'working', 'completed', 'departed'].map((st) => (
              <option key={st} value={st}>
                {st.toUpperCase()}
              </option>
            ))}
          </Form.Select>
        </div>

        {canCreate && (
          <Link to="/voyages/create" className="btn btn-primary btn-sm">
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />
            Tambah Kunjungan Kapal
          </Link>
        )}
      </div>


      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {loading ? (
            <div className="py-5 text-center">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabel kunjungan kapal">
              <Table hover className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Kapal</th>
                    <th>No. Voyage / Operasi</th>
                    <th>Agen</th>
                    <th>Dermaga &amp; ETA</th>
                    <th>Kelengkapan Dokumen</th>
                    <th>Status</th>
                    <th className="text-end">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {voyages.map((v) => {
                    const doc = v.completeness ?? {};
                    return (
                      <tr key={v.id}>
                        <td className="fw-semibold">{v.vessel?.vessel_name}</td>
                        <td>
                          <div>{v.voyage_number}</div>
                          <small className="text-body-secondary text-uppercase">{v.operation_type}</small>
                        </td>
                        <td>{v.agent?.name}</td>
                        <td className="small">
                          <div>{v.berth_location || '-'}</div>
                          <div className="text-body-secondary">{v.eta ? `${v.eta} WIB` : '-'}</div>
                        </td>
                        <td style={{ minWidth: '170px' }}>
                          <div className="d-flex justify-content-between small mb-1">
                            <Badge bg={doc.percent === 100 ? 'success' : 'warning'}>
                              {doc.verified}/{doc.total} Lengkap
                            </Badge>
                            {doc.missing_or_expired > 0 && (
                              <Badge bg="danger">{doc.missing_or_expired} Alert</Badge>
                            )}
                          </div>
                          <ProgressBar
                            now={doc.percent ?? 0}
                            variant={doc.percent === 100 ? 'success' : 'warning'}
                            style={{ height: '6px' }}
                          />
                        </td>
                        <td>
                          <Badge bg="secondary">{String(v.status).toUpperCase()}</Badge>
                        </td>
                        <td className="text-end">
                          <Link to={`/voyages/${v.id}`} className="btn btn-sm btn-primary">
                            Kelola
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                  {voyages.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center text-body-secondary py-4">
                        Tidak ada data kunjungan kapal.
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>
    </>
  );
}
