import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Spinner } from 'react-bootstrap';
import AppPagination from '../../components/AppPagination';
import Table from '../../components/SortableTable';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { exportVoyagesToExcel, exportVoyagesToPdf } from '../../utils/exportVoyages';
import { formatNumber } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

export default function VesselDetailPage() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [forceDeleteTarget, setForceDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [voyagePage, setVoyagePage] = useState(1);
  const [voyagePerPage, setVoyagePerPage] = useState(10);

  const canManageVoyage = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS]);

  const loadVessel = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/vessels/${id}`);
      setData(res.data?.data ?? null);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat daftar voyage kapal.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadVessel();
  }, [loadVessel]);

  const handleConfirmSoftDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      await api.delete(`/voyages/${deleteTarget.id}`);
      setDeleteTarget(null);
      await loadVessel();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus sementara voyage.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleRestoreVoyage = async (voyage) => {
    setErrorMsg('');
    try {
      await api.post(`/voyages/${voyage.id}/restore`);
      await loadVessel();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memulihkan voyage.');
    }
  };

  const handleConfirmForceDelete = async () => {
    if (!forceDeleteTarget) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      await api.delete(`/voyages/${forceDeleteTarget.id}/force`);
      setForceDeleteTarget(null);
      await loadVessel();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus permanen voyage.');
      setForceDeleteTarget(null);
    } finally {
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

  if (!data?.vessel) {
    return <Alert variant="danger">{errorMsg || 'Kapal tidak ditemukan.'}</Alert>;
  }

  const { vessel, voyages = [], trashed_voyages: trashedVoyages = [] } = data;
  const totalVoyages = voyages.length;
  const totalVoyagePages = Math.max(1, Math.ceil(totalVoyages / voyagePerPage));
  const safeVoyagePage = Math.min(voyagePage, totalVoyagePages);
  const voyageStart = (safeVoyagePage - 1) * voyagePerPage;
  const paginatedVoyages = voyages.slice(voyageStart, voyageStart + voyagePerPage);

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <BackButton fallbackTo="/vessels" fallbackLabel="Kembali ke Kapal & Voyage" />
        {canManageVoyage && (
          <div className="d-flex flex-wrap gap-2">
            <Link to={`/vessels/${vessel.id}/edit`} className="btn btn-outline-warning btn-sm">
              <i className="bi bi-pencil-square me-1" aria-hidden="true" />
              Edit Kapal
            </Link>
            <Link to={`/vessels/${vessel.id}/voyages/create`} className="btn btn-primary btn-sm">
              <i className="bi bi-plus-lg me-1" aria-hidden="true" />
              Tambah Voyage untuk {vessel.vessel_name}
            </Link>
          </div>
        )}
      </div>


      <Card className="border-0 shadow-sm mb-4">
        <Card.Body className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div>
            <h2 className="h4 fw-bold mb-1">{vessel.vessel_name}</h2>
            <div className="small text-body-secondary">
              IMO: <code>{vessel.imo_number || '-'}</code> &middot; Call Sign:{' '}
              <strong>{vessel.call_sign || '-'}</strong> &middot; Bendera: <strong>{vessel.flag || '-'}</strong> &middot;
              Tipe: <strong>{vessel.vessel_type || '-'}</strong>
            </div>
          </div>
          <div className="d-flex gap-3 text-end small">
            <div>
              <div className="text-body-secondary">Gross Tonnage</div>
              <div className="fw-bold fs-6">{formatNumber(vessel.gross_tonnage)} GT</div>
            </div>
            <div>
              <div className="text-body-secondary">Deadweight</div>
              <div className="fw-bold fs-6">{formatNumber(vessel.dwt)} DWT</div>
            </div>
            <div>
              <div className="text-body-secondary">Total Voyage</div>
              <div className="fw-bold fs-6">{voyages.length}</div>
            </div>
          </div>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-2">
            <h3 className="h6 fw-semibold mb-0">Daftar Voyage — {vessel.vessel_name}</h3>
            <Badge bg="secondary">{voyages.length} Voyage</Badge>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-1">
            <Form.Select
              size="sm"
              aria-label="Jumlah voyage per halaman"
              style={{ width: 'auto' }}
              value={voyagePerPage}
              onChange={(e) => {
                setVoyagePerPage(Number(e.target.value));
                setVoyagePage(1);
              }}
            >
              <option value={5}>5 / hal</option>
              <option value={10}>10 / hal</option>
              <option value={20}>20 / hal</option>
              <option value={50}>50 / hal</option>
            </Form.Select>
            <Button
              type="button"
              size="sm"
              variant="outline-success"
              disabled={voyages.length === 0}
              onClick={async () => {
                await exportVoyagesToExcel({ vessel, voyages });
                showToast({
                  action: 'create',
                  title: 'Export Excel',
                  message: `Berhasil mengunduh ${voyages.length} voyage ke Excel.`,
                });
              }}
            >
              <i className="bi bi-file-earmark-excel me-1" aria-hidden="true" />
              Export Excel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline-danger"
              disabled={voyages.length === 0}
              onClick={async () => {
                await exportVoyagesToPdf({ vessel, voyages });
                showToast({
                  action: 'create',
                  title: 'Export PDF',
                  message: `Berhasil mengunduh ${voyages.length} voyage ke PDF.`,
                });
              }}
            >
              <i className="bi bi-file-earmark-pdf me-1" aria-hidden="true" />
              Export PDF
            </Button>
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabel daftar voyage kapal">
            <Table hover className="align-middle mb-0">
              <thead>
                <tr>
                  <th>No. Voyage / Operasi</th>
                  <th>Agen Kapal</th>
                  <th>Lokasi Sandar</th>
                  <th>ETA / ETD (WIB)</th>
                  <th className="text-end">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {paginatedVoyages.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <div className="fw-semibold">{v.voyage_number}</div>
                        <small className="text-body-secondary text-uppercase">{v.operation_type}</small>
                      </td>
                      <td>{v.agent?.name || '-'}</td>
                      <td>{v.berth_location || '-'}</td>
                      <td className="small">
                        <div>ETA: {v.eta ? `${v.eta} WIB` : '-'}</div>
                        <div className="text-body-secondary">ETD: {v.etd ? `${v.etd} WIB` : '-'}</div>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Link
                            to={`/vessels/${vessel.id}/voyages/${v.id}`}
                            className="btn btn-sm btn-outline-info"
                            title="Detail Voyage"
                            aria-label={`Detail ${v.voyage_number}`}
                          >
                            <i className="bi bi-eye" aria-hidden="true" />
                          </Link>
                          {canManageVoyage && (
                            <>
                              <Link
                                to={`/vessels/${vessel.id}/voyages/${v.id}/edit`}
                                className="btn btn-sm btn-outline-warning"
                                title="Edit Voyage"
                                aria-label={`Edit ${v.voyage_number}`}
                              >
                                <i className="bi bi-pencil-square" aria-hidden="true" />
                              </Link>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Sementara (Temporary Delete)"
                                aria-label={`Hapus ${v.voyage_number}`}
                                onClick={() => setDeleteTarget(v)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                ))}
                {paginatedVoyages.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center text-body-secondary py-4">
                      Belum ada voyage aktif untuk kapal ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
        {totalVoyages > 0 && (
          <Card.Footer className="bg-transparent border-top py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
            <small className="text-body-secondary">
              Menampilkan {voyageStart + 1}&ndash;{Math.min(voyageStart + voyagePerPage, totalVoyages)} dari{' '}
              {totalVoyages} voyage
            </small>
            <AppPagination
              currentPage={safeVoyagePage}
              totalPages={totalVoyagePages}
              onPageChange={setVoyagePage}
              ariaLabel="Navigasi halaman daftar voyage"
            />
          </Card.Footer>
        )}
      </Card>

      {canManageVoyage && trashedVoyages.length > 0 && (
        <Card className="border-0 shadow-sm border-start border-warning border-3">
          <Card.Header className="bg-transparent border-bottom py-3 d-flex justify-content-between align-items-center">
            <h3 className="h6 fw-semibold mb-0 text-warning-emphasis">
              <i className="bi bi-archive me-2" aria-hidden="true" />
              Arsip Sementara Voyage (Temporary Delete)
            </h3>
            <Badge bg="warning" text="dark">
              {trashedVoyages.length} Terhapus Sementara
            </Badge>
          </Card.Header>
          <Card.Body className="p-0">
            <div className="table-responsive">
              <Table hover size="sm" className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>No. Voyage</th>
                    <th>Agen</th>
                    <th>Lokasi Sandar</th>
                    <th>Status</th>
                    <th>Dihapus Pada (WIB)</th>
                    <th className="text-end">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {trashedVoyages.map((tv) => (
                    <tr key={tv.id}>
                      <td>
                        <div className="fw-semibold">{tv.voyage_number}</div>
                        <small className="text-body-secondary text-uppercase">{tv.operation_type}</small>
                      </td>
                      <td>{tv.agent?.name || '-'}</td>
                      <td>{tv.berth_location || '-'}</td>
                      <td>
                        <Badge bg="secondary">{String(tv.status).toUpperCase()}</Badge>
                      </td>
                      <td className="small text-body-secondary">{tv.deleted_at ? `${tv.deleted_at} WIB` : '-'}</td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-success"
                            title="Pulihkan Voyage"
                            aria-label={`Pulihkan ${tv.voyage_number}`}
                            onClick={() => handleRestoreVoyage(tv)}
                          >
                            <i className="bi bi-arrow-counterclockwise" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-danger"
                            title="Hapus Permanen"
                            aria-label={`Hapus Permanen ${tv.voyage_number}`}
                            onClick={() => setForceDeleteTarget(tv)}
                          >
                            <i className="bi bi-trash-fill" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card.Body>
        </Card>
      )}

      <ConfirmDeleteModal
        show={Boolean(deleteTarget)}
        title="Hapus Sementara Voyage"
        itemName={deleteTarget?.voyage_number}
        message={
          <>
            Apakah Anda yakin ingin memindahkan voyage <strong>&ldquo;{deleteTarget?.voyage_number}&rdquo;</strong> ke
            arsip sementara? Data masih dapat dipulihkan kembali.
          </>
        }
        loading={deleting}
        onConfirm={handleConfirmSoftDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDeleteModal
        show={Boolean(forceDeleteTarget)}
        title="Hapus Permanen Voyage"
        itemName={forceDeleteTarget?.voyage_number}
        loading={deleting}
        onConfirm={handleConfirmForceDelete}
        onCancel={() => setForceDeleteTarget(null)}
      />
    </>
  );
}
