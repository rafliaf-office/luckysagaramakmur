import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form, Spinner } from 'react-bootstrap';
import Table from '../../components/SortableTable';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { formatNumber, formatQty } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

const STATUS_BADGE = {
  loading: 'warning',
  in_transit: 'info',
  delivered: 'success',
  dispute: 'danger',
};

export default function DeliveriesPage() {
  const { hasRole } = useAuth();
  const [deliveries, setDeliveries] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [podNames, setPodNames] = useState({});
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const canGate = hasRole([ROLES.SUPERADMIN, ROLES.ADMIN_OPS, ROLES.TALLY, ROLES.SECURITY]);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/deliveries', {
        params: {
          q: search || undefined,
          status: statusFilter || undefined,
        },
      });
      setDeliveries(res.data?.data?.deliveries ?? []);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat daftar pengiriman.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const handleGateAction = async (deliveryId, action) => {
    setNotice('');
    setErrorMsg('');
    try {
      const res = await api.patch(`/deliveries/${deliveryId}/gate`, {
        action,
        pod_receiver_name: podNames[deliveryId] || undefined,
      });
      setNotice(res.data?.message || 'Status pengiriman diperbarui.');
      await loadDeliveries();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memperbarui status gate.');
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex flex-wrap gap-2">
          <Form.Control
            size="sm"
            type="search"
            placeholder="Cari nopol / SJ / sopir..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '230px' }}
          />
          <Form.Select
            size="sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: '160px' }}
          >
            <option value="">Semua Status</option>
            {['loading', 'in_transit', 'delivered', 'dispute'].map((st) => (
              <option key={st} value={st}>
                {st.toUpperCase()}
              </option>
            ))}
          </Form.Select>
        </div>
        <Link to="/manifests" className="btn btn-primary btn-sm">
          Input Ritase di Manifest
        </Link>
      </div>


      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          {loading ? (
            <div className="py-5 text-center">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : (
            <div className="table-responsive" tabIndex={0} role="region" aria-label="Tabel pengiriman dan gate control">
              <Table hover className="align-middle mb-0">
                <thead>
                  <tr>
                    <th>Surat Jalan / QR</th>
                    <th>Kapal &amp; Muatan</th>
                    <th>Nopol / Vendor</th>
                    <th>Tgl &amp; Shift</th>
                    <th>Qty &amp; Netto</th>
                    <th>Status</th>
                    <th className="text-end">Gate / POD</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveries.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <div className="fw-semibold">{d.sj_number}</div>
                        <small className="text-body-secondary font-monospace">
                          {String(d.qr_token || '').slice(0, 8)}
                        </small>
                      </td>
                      <td className="small">
                        <div className="fw-medium">{d.commodity_name}</div>
                        <div className="text-body-secondary">{d.vessel_name}</div>
                      </td>
                      <td>
                        <div className="fw-semibold">{d.truck_plate}</div>
                        <small className="text-body-secondary">{d.transporter_name}</small>
                      </td>
                      <td className="small">
                        <div>{d.work_date}</div>
                        <Badge bg="secondary">Shift {d.shift_number}</Badge>
                      </td>
                      <td className="small">
                        <div className="fw-semibold">
                          {formatQty(d.qty_delivered, 3)} {d.unit_type}
                        </div>
                        {d.gross_weight_kg > 0 && (
                          <div className="text-body-secondary">Netto: {formatNumber(d.net_weight_kg)} Kg</div>
                        )}
                      </td>
                      <td>
                        <Badge bg={STATUS_BADGE[d.status] || 'secondary'}>
                          {String(d.status).toUpperCase()}
                        </Badge>
                        {d.pod_receiver_name && (
                          <div className="small text-body-secondary">POD: {d.pod_receiver_name}</div>
                        )}
                      </td>
                      <td className="text-end">
                        {canGate && (
                          <div className="d-inline-flex flex-wrap gap-1 justify-content-end">
                            {d.status === 'loading' && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline-primary"
                                onClick={() => handleGateAction(d.id, 'gate_out')}
                              >
                                Gate Out
                              </Button>
                            )}
                            {d.status === 'in_transit' && (
                              <>
                                <Form.Control
                                  size="sm"
                                  placeholder="Penerima POD"
                                  value={podNames[d.id] || ''}
                                  onChange={(e) => setPodNames({ ...podNames, [d.id]: e.target.value })}
                                  style={{ width: '120px' }}
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="success"
                                  onClick={() => handleGateAction(d.id, 'delivered')}
                                >
                                  POD Selesai
                                </Button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {deliveries.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center text-body-secondary py-4">
                        Belum ada data pengiriman.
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
