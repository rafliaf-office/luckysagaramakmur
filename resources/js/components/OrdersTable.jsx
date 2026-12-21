import { useId, useMemo, useState } from 'react';
import { Badge, Card, Col, Form, InputGroup, Row } from 'react-bootstrap';
import { RECENT_ORDERS } from '../data/mockData';

const STATUS_BADGE = {
  Selesai: 'success',
  Diproses: 'warning',
  Dikirim: 'info',
  Dibatalkan: 'danger',
};

export default function OrdersTable() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const captionId = useId();

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RECENT_ORDERS.filter((order) => {
      const matchesStatus = statusFilter === 'Semua' || order.status === statusFilter;
      const matchesSearch =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.customer.toLowerCase().includes(q) ||
        order.product.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [search, statusFilter]);

  return (
    <Card className="border-0 shadow-sm">
      <Card.Header className="bg-transparent border-0 pt-3 pb-2">
        <Row className="g-2 align-items-center">
          <Col md={5}>
            <Card.Title as="h2" className="h6 fw-semibold mb-0">
              Pesanan Terbaru
            </Card.Title>
          </Col>
          <Col md={4}>
            <InputGroup size="sm">
              <InputGroup.Text>
                <i className="bi bi-search" aria-hidden="true" />
              </InputGroup.Text>
              <Form.Control
                type="search"
                placeholder="Cari ID, pelanggan, atau produk..."
                aria-label="Cari pesanan"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </InputGroup>
          </Col>
          <Col md={3}>
            <Form.Select
              size="sm"
              aria-label="Filter status pesanan"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="Semua">Semua Status</option>
              <option value="Selesai">Selesai</option>
              <option value="Diproses">Diproses</option>
              <option value="Dikirim">Dikirim</option>
              <option value="Dibatalkan">Dibatalkan</option>
            </Form.Select>
          </Col>
        </Row>
      </Card.Header>

      <Card.Body className="pt-2">
        <div tabIndex={0} role="region" aria-labelledby={captionId} className="table-wrapper">
          <table className="responsive-data-table">
            <caption id={captionId}>
              Menampilkan {filteredOrders.length} dari {RECENT_ORDERS.length} pesanan terbaru
            </caption>
            <thead>
              <tr>
                <th scope="col">ID Pesanan</th>
                <th scope="col">Pelanggan</th>
                <th scope="col">Produk</th>
                <th scope="col">Tanggal</th>
                <th scope="col">Total</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-body-secondary py-4">
                    Tidak ada pesanan yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <th scope="row">{order.id}</th>
                    <td>{order.customer}</td>
                    <td>{order.product}</td>
                    <td>{order.date}</td>
                    <td className="fw-medium">{order.amount}</td>
                    <td>
                      <Badge bg={STATUS_BADGE[order.status] ?? 'secondary'}>{order.status}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card.Body>
    </Card>
  );
}
