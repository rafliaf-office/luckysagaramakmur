import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Form, Spinner } from 'react-bootstrap';
import AppPagination from '../../components/AppPagination';
import Table from '../../components/SortableTable';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import { useAuth } from '../../context/AuthContext';
import { formatNumber } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

export default function VesselsPage() {
  const { hasRole } = useAuth();
  const [vessels, setVessels] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canCreate = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS]);

  const loadVessels = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/vessels', { params: { q: search || undefined } });
      setVessels(res.data?.data?.vessels ?? []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat daftar kapal.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    setPage(1);
    loadVessels();
  }, [loadVessels]);

  const totalVessels = vessels.length;
  const totalPages = Math.max(1, Math.ceil(totalVessels / perPage));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * perPage;
  const paginatedVessels = vessels.slice(startIndex, startIndex + perPage);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      await api.delete(`/vessels/${deleteTarget.id}`);
      setDeleteTarget(null);
      await loadVessels();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus kapal.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <Form.Control
          size="sm"
          type="search"
          placeholder="Cari nama kapal / IMO / call sign..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '260px' }}
        />

        {canCreate && (
          <Link to="/vessels/create" className="btn btn-primary btn-sm">
            <i className="bi bi-plus-lg me-1" aria-hidden="true" />
            Tambah Kapal
          </Link>
        )}
      </div>


      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-2">
            <h2 className="h6 fw-semibold mb-0">Daftar Kapal &amp; Ringkasan Voyage</h2>
            <Badge bg="secondary">{totalVessels} Kapal</Badge>
          </div>
          <Form.Select
            size="sm"
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setPage(1);
            }}
            style={{ width: 'auto' }}
            aria-label="Jumlah baris per halaman"
          >
            <option value={10}>10 / hal</option>
            <option value={25}>25 / hal</option>
            <option value={50}>50 / hal</option>
            <option value={100}>100 / hal</option>
          </Form.Select>
        </Card.Header>
        <Card.Body className="p-0">
          {loading ? (
            <div className="py-5 text-center">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabel daftar kapal">
              <Table hover className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Nama Kapal</th>
                    <th>IMO / Call Sign</th>
                    <th>Tipe Kapal</th>
                    <th>GT / DWT</th>
                    <th>Voyage</th>
                    <th className="text-end">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedVessels.map((vessel) => (
                    <tr key={vessel.id}>
                      <td>
                        <div className="fw-bold">{vessel.vessel_name}</div>
                        <small className="text-body-secondary">{vessel.flag || '-'}</small>
                      </td>
                      <td className="small">
                        <div>
                          IMO: <code>{vessel.imo_number || '-'}</code>
                        </div>
                        <div className="text-body-secondary">
                          Call Sign: <strong className="text-body">{vessel.call_sign || '-'}</strong>
                        </div>
                      </td>
                      <td>{vessel.vessel_type || '-'}</td>
                      <td className="small">
                        <div>{formatNumber(vessel.gross_tonnage)} GT</div>
                        <div className="text-body-secondary">{formatNumber(vessel.dwt)} DWT</div>
                      </td>
                      <td>
                        <div className="d-flex flex-wrap gap-1">
                          <Badge bg="primary">{vessel.voyages_count} Voyage</Badge>
                          {vessel.active_voyages_count > 0 && (
                            <Badge bg="success">{vessel.active_voyages_count} Aktif</Badge>
                          )}
                        </div>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Link
                            to={`/vessels/${vessel.id}`}
                            className="btn btn-sm btn-outline-info"
                            title="Pilih Voyage"
                            aria-label={`Pilih Voyage ${vessel.vessel_name}`}
                          >
                            <i className="bi bi-eye" aria-hidden="true" />
                          </Link>
                          {canCreate && (
                            <>
                              <Link
                                to={`/vessels/${vessel.id}/edit`}
                                className="btn btn-sm btn-outline-warning"
                                title="Edit Kapal"
                                aria-label={`Edit ${vessel.vessel_name}`}
                              >
                                <i className="bi bi-pencil-square" aria-hidden="true" />
                              </Link>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Kapal"
                                aria-label={`Hapus ${vessel.vessel_name}`}
                                onClick={() => setDeleteTarget(vessel)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {paginatedVessels.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center text-body-secondary py-4">
                        Tidak ada data kapal.
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
        {!loading && totalVessels > 0 && (
          <Card.Footer className="bg-transparent border-top py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <small className="text-body-secondary">
              Menampilkan {startIndex + 1}&ndash;{Math.min(startIndex + perPage, totalVessels)} dari{' '}
              {totalVessels} kapal
            </small>
            <AppPagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
              ariaLabel="Navigasi halaman daftar kapal"
            />
          </Card.Footer>
        )}
      </Card>

      <ConfirmDeleteModal
        show={Boolean(deleteTarget)}
        title="Hapus Data Kapal"
        itemName={deleteTarget?.vessel_name}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
