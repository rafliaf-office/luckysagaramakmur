import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Spinner } from 'react-bootstrap';
import Table from '../../components/SortableTable';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import { useAuth } from '../../context/AuthContext';
import { formatIdr } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

const INV_BADGE = {
  draft_proforma: 'secondary',
  waiting_approval: 'warning',
  issued: 'primary',
  partial_paid: 'info',
  paid: 'success',
  overdue: 'danger',
  void: 'dark',
};

export default function InvoicesPage() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  const [invoices, setInvoices] = useState([]);
  const [voyages, setVoyages] = useState([]);
  const [partners, setPartners] = useState([]);
  const [voyageId, setVoyageId] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canCreate = hasRole([ROLES.SUPERADMIN, ROLES.FINANCE]);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/invoices');
      const d = res.data?.data ?? {};
      setInvoices(d.invoices ?? []);
      setVoyages(d.voyages ?? []);
      setPartners(d.partners ?? []);
      setVoyageId((prev) => prev || String(d.voyages?.[0]?.id ?? ''));
      setPartnerId((prev) => prev || String(d.partners?.[0]?.id ?? ''));
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat daftar tagihan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const handleCreateProforma = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.post('/invoices/from-voyage', {
        voyage_id: voyageId,
        bill_to_partner_id: partnerId,
      });
      const created = res.data?.data?.invoice;
      if (created?.id) {
        navigate(`/invoices/${created.id}`);
      } else {
        await loadInvoices();
      }
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal membuat proforma.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      await api.delete(`/invoices/${deleteTarget.id}`);
      setDeleteTarget(null);
      await loadInvoices();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menghapus tagihan.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      {canCreate && (
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body>
            <form onSubmit={handleCreateProforma} className="row g-2 align-items-end">
              <Col md={4}>
                <Form.Label className="small fw-medium mb-1">Pilih Kunjungan Kapal</Form.Label>
                <Form.Select
                  size="sm"
                  value={voyageId}
                  onChange={(e) => setVoyageId(e.target.value)}
                  required
                >
                  {voyages.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.vessel?.vessel_name} — {v.voyage_number}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label className="small fw-medium mb-1">Tagih Kepada (Partner)</Form.Label>
                <Form.Select
                  size="sm"
                  value={partnerId}
                  onChange={(e) => setPartnerId(e.target.value)}
                  required
                >
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.partner_type})
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Button type="submit" size="sm" variant="primary" className="w-100 fw-semibold" disabled={submitting}>
                  <i className="bi bi-file-earmark-plus me-1" aria-hidden="true" />
                  {submitting ? 'Memproses...' : 'Generate Proforma Otomatis'}
                </Button>
              </Col>
            </form>
          </Card.Body>
        </Card>
      )}


      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {loading ? (
            <div className="py-5 text-center">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Daftar proforma dan invoice">
              <Table hover className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Proforma / Invoice</th>
                    <th>Kapal &amp; Partner</th>
                    <th className="text-end">Subtotal</th>
                    <th className="text-end">Grand Total (+PPN)</th>
                    <th className="text-end">Net Receivable (-PPh23)</th>
                    <th className="text-end">Terbayar</th>
                    <th>Status</th>
                    <th className="text-end">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td>
                        <div className="fw-semibold">{inv.invoice_number || inv.proforma_number}</div>
                        <small className="text-body-secondary">{inv.proforma_number}</small>
                      </td>
                      <td className="small">
                        <div className="fw-medium">{inv.bill_to_partner?.name}</div>
                        <div className="text-body-secondary">
                          {inv.voyage?.vessel_name} ({inv.voyage?.voyage_number})
                        </div>
                      </td>
                      <td className="text-end">{formatIdr(inv.subtotal_amount)}</td>
                      <td className="text-end fw-semibold">{formatIdr(inv.grand_total)}</td>
                      <td className="text-end text-primary fw-semibold">{formatIdr(inv.net_receivable)}</td>
                      <td className="text-end">{formatIdr(inv.paid_amount)}</td>
                      <td>
                        <Badge bg={INV_BADGE[inv.status] || 'secondary'}>
                          {String(inv.status).toUpperCase()}
                        </Badge>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Link to={`/invoices/${inv.id}`} className="btn btn-sm btn-outline-primary">
                            Detail / Cetak
                          </Link>
                          {canCreate && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline-danger"
                              title="Hapus Tagihan"
                              aria-label={`Hapus tagihan ${inv.invoice_number || inv.proforma_number}`}
                              onClick={() => setDeleteTarget(inv)}
                            >
                              <i className="bi bi-trash" aria-hidden="true" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center text-body-secondary py-4">
                        Belum ada proforma atau invoice.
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
        title="Hapus Tagihan"
        itemName={deleteTarget ? deleteTarget.invoice_number || deleteTarget.proforma_number : ''}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
