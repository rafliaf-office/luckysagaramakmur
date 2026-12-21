import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Spinner } from 'react-bootstrap';
import Table from '../../components/SortableTable';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import { useAuth } from '../../context/AuthContext';
import { formatNumber } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

export default function ManifestsPage() {
  const { hasRole } = useAuth();
  const [manifests, setManifests] = useState([]);
  const [mode, setMode] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canDelete = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.DOC_OFFICER]);

  const loadManifests = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/manifests', {
        params: { handling_mode: mode || undefined },
      });
      setManifests(res.data?.data?.manifests ?? []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat daftar manifest.');
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    loadManifests();
  }, [loadManifests]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      await api.delete(`/manifests/${deleteTarget.id}`);
      setDeleteTarget(null);
      await loadManifests();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus manifest.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap gap-2 mb-3">
        <Button
          type="button"
          size="sm"
          variant={mode === '' ? 'primary' : 'outline-secondary'}
          onClick={() => setMode('')}
        >
          Semua Profil
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === 'packaged_default' ? 'primary' : 'outline-secondary'}
          onClick={() => setMode('packaged_default')}
        >
          Kargo Kemasan (Packaged)
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === 'bulk' ? 'primary' : 'outline-secondary'}
          onClick={() => setMode('bulk')}
        >
          Jalur Curah (Bulk)
        </Button>
      </div>


      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {loading ? (
            <div className="py-5 text-center">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabel manifest muatan">
              <Table hover className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Kapal &amp; Voyage</th>
                    <th>B/L &amp; Komoditas</th>
                    <th>Profil Muatan</th>
                    <th>Target</th>
                    <th>Terkirim / Realisasi</th>
                    <th>Balance / Susut</th>
                    <th className="text-end">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {manifests.map((m) => {
                    const isBulk = m.cargo_profile?.handling_mode === 'bulk';
                    return (
                      <tr key={m.id}>
                        <td>
                          <div className="fw-semibold">{m.voyage?.vessel_name}</div>
                          <small className="text-body-secondary">{m.voyage?.voyage_number}</small>
                        </td>
                        <td>
                          <div className="fw-medium">{m.commodity_name}</div>
                          <small className="text-body-secondary">
                            {m.bl_number} &middot; {m.consignee_name}
                          </small>
                        </td>
                        <td>
                          <Badge bg={isBulk ? 'warning' : 'info'}>{m.cargo_profile?.code}</Badge>
                        </td>
                        <td>
                          {formatNumber(m.manifest_qty)} {m.unit_type}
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
                            <Link to={`/manifests/${m.id}`} className="btn btn-sm btn-primary">
                              Operasional &amp; WA
                            </Link>
                            {canDelete && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-danger"
                                title="Hapus Manifest"
                                aria-label={`Hapus manifest ${m.bl_number}`}
                                onClick={() => setDeleteTarget(m)}
                              >
                                <i className="bi bi-trash" aria-hidden="true" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {manifests.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center text-body-secondary py-4">
                        Belum ada manifest.
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>

      <ConfirmDeleteModal
        show={Boolean(deleteTarget)}
        title="Hapus Manifest"
        itemName={deleteTarget ? `${deleteTarget.commodity_name} (${deleteTarget.bl_number})` : ''}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
