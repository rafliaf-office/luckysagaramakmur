import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, ListGroup, Row, Spinner } from 'react-bootstrap';
import Table from '../../components/SortableTable';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/axios';
import BackButton from '../../components/BackButton';
import BrandLogo from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { formatIdr, formatNumber } from '../../utils/format';
import { ROLES } from '../../utils/roleRedirect';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const { hasRole } = useAuth();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [itemForm, setItemForm] = useState({ description: '', qty: '1', billing_unit: 'unit', unit_price: '' });
  const [taxInvoiceNumber, setTaxInvoiceNumber] = useState('');
  const [paymentForm, setPaymentForm] = useState({
    payment_date: new Date().toISOString().slice(0, 10),
    amount_paid: '',
    payment_method: 'Transfer Bank',
    pph23_withholding_slip: '',
  });

  const canManage = hasRole([ROLES.SUPERADMIN, ROLES.FINANCE]);

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/invoices/${id}`);
      setInvoice(res.data?.data?.invoice ?? null);
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal memuat detail tagihan.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const handleAddItem = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      const res = await api.post(`/invoices/${id}/items`, itemForm);
      setNotice(res.data?.message || 'Item ditambahkan.');
      setItemForm({ description: '', qty: '1', billing_unit: 'unit', unit_price: '' });
      await loadInvoice();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menambah item.');
    }
  };

  const handleIssue = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      const res = await api.post(`/invoices/${id}/issue`, { tax_invoice_number: taxInvoiceNumber });
      setNotice(res.data?.message || 'Invoice resmi diterbitkan.');
      await loadInvoice();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal menerbitkan invoice.');
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    setNotice('');
    setErrorMsg('');
    try {
      const res = await api.post(`/invoices/${id}/payments`, paymentForm);
      setNotice(res.data?.message || 'Pembayaran dicatat.');
      setPaymentForm((prev) => ({ ...prev, amount_paid: '', pph23_withholding_slip: '' }));
      await loadInvoice();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Gagal mencatat pembayaran.');
    }
  };

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!invoice) {
    return <Alert variant="danger">{errorMsg || 'Invoice tidak ditemukan.'}</Alert>;
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 d-print-none">
        <BackButton fallbackTo="/invoices" fallbackLabel="Kembali ke Tagihan & Invoice" />
        <Button type="button" variant="outline-primary" size="sm" onClick={() => window.print()}>
          <i className="bi bi-printer me-1" aria-hidden="true" />
          Cetak Invoice / Proforma
        </Button>
      </div>


      <Card className="border-0 shadow-sm mb-4">
        <Card.Body className="p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-start border-bottom pb-3 mb-4 gap-3">
            <div className="d-flex align-items-center gap-3">
              <BrandLogo size="lg" alt="Logo PBM LSM" />
              <div>
                <h2 className="h4 fw-bold mb-1">PT. PBM LSM Stevedoring</h2>
                <div className="small text-body-secondary">Perusahaan Bongkar Muat Kepelabuhanan</div>
              </div>
            </div>
            <div className="text-md-end">
              <Badge bg="primary" className="mb-1">
                {String(invoice.status).toUpperCase()}
              </Badge>
              <div className="fw-bold fs-5">{invoice.invoice_number || invoice.proforma_number}</div>
              <div className="small text-body-secondary">Proforma: {invoice.proforma_number}</div>
              {invoice.tax_invoice_number && (
                <div className="small text-body-secondary">Faktur Pajak: {invoice.tax_invoice_number}</div>
              )}
            </div>
          </div>

          <Row className="g-3 mb-4 small">
            <Col md={6}>
              <div className="text-body-secondary">Ditagihkan Kepada:</div>
              <div className="fw-bold fs-6">{invoice.bill_to_partner?.name}</div>
              <div>NPWP: {invoice.bill_to_partner?.npwp || '-'}</div>
              <div>{invoice.bill_to_partner?.address || '-'}</div>
            </Col>
            <Col md={6} className="text-md-end">
              <div>
                Kapal: <strong>{invoice.voyage?.vessel?.vessel_name}</strong> ({invoice.voyage?.voyage_number})
              </div>
              <div>
                Tanggal Terbit: <strong>{invoice.issue_date || '-'}</strong>
              </div>
              <div>
                Jatuh Tempo: <strong>{invoice.due_date || '-'}</strong>
              </div>
            </Col>
          </Row>

          <Table bordered responsive className="align-middle mb-4">
            <thead>
              <tr>
                <th>#</th>
                <th>Deskripsi Jasa / Item</th>
                <th className="text-end">Qty</th>
                <th>Satuan</th>
                <th className="text-end">Harga Satuan</th>
                <th className="text-end">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items?.map((item, idx) => (
                <tr key={item.id}>
                  <td>{idx + 1}</td>
                  <td>
                    {item.description}{' '}
                    {item.is_taxable_ppn && (
                      <Badge bg="light" text="dark" className="border ms-1">
                        PPN
                      </Badge>
                    )}
                  </td>
                  <td className="text-end">{formatNumber(item.qty, 2)}</td>
                  <td className="text-uppercase">{item.billing_unit}</td>
                  <td className="text-end">{formatIdr(item.unit_price)}</td>
                  <td className="text-end fw-semibold">{formatIdr(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </Table>

          <Row className="justify-content-end">
            <Col md={5}>
              <Table size="sm" className="align-middle mb-0">
                <tbody>
                  <tr>
                    <td>Subtotal</td>
                    <td className="text-end">{formatIdr(invoice.subtotal_amount)}</td>
                  </tr>
                  <tr>
                    <td>Diskon</td>
                    <td className="text-end">{formatIdr(invoice.discount_amount)}</td>
                  </tr>
                  <tr>
                    <td>PPN ({formatNumber(invoice.ppn_rate)}%)</td>
                    <td className="text-end">{formatIdr(invoice.ppn_amount)}</td>
                  </tr>
                  <tr className="fw-bold">
                    <td>Grand Total</td>
                    <td className="text-end">{formatIdr(invoice.grand_total)}</td>
                  </tr>
                  <tr className="text-danger">
                    <td>Potongan PPh 23</td>
                    <td className="text-end">- {formatIdr(invoice.pph23_amount)}</td>
                  </tr>
                  <tr className="table-primary fw-bold">
                    <td>Net Receivable (Tagihan Bersih)</td>
                    <td className="text-end">{formatIdr(invoice.net_receivable)}</td>
                  </tr>
                  <tr>
                    <td>Sudah Dibayar</td>
                    <td className="text-end text-success fw-semibold">{formatIdr(invoice.paid_amount)}</td>
                  </tr>
                </tbody>
              </Table>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {canManage && (
        <Row className="g-4 d-print-none">
          <Col lg={6}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Header className="bg-transparent border-bottom py-3">
                <h3 className="h6 fw-semibold mb-0">Tambah Item Manual &amp; Terbitkan Invoice</h3>
              </Card.Header>
              <Card.Body>
                <form onSubmit={handleAddItem} className="row g-2 mb-4 pb-3 border-bottom">
                  <Col xs={12}>
                    <Form.Control
                      size="sm"
                      placeholder="Deskripsi item tagihan..."
                      value={itemForm.description}
                      onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                      required
                    />
                  </Col>
                  <Col xs={4}>
                    <Form.Control
                      size="sm"
                      type="number"
                      step="0.01"
                      placeholder="Qty"
                      value={itemForm.qty}
                      onChange={(e) => setItemForm({ ...itemForm, qty: e.target.value })}
                      required
                    />
                  </Col>
                  <Col xs={4}>
                    <Form.Control
                      size="sm"
                      placeholder="Satuan"
                      value={itemForm.billing_unit}
                      onChange={(e) => setItemForm({ ...itemForm, billing_unit: e.target.value })}
                      required
                    />
                  </Col>
                  <Col xs={4}>
                    <Form.Control
                      size="sm"
                      type="number"
                      step="0.01"
                      placeholder="Harga (Rp)"
                      value={itemForm.unit_price}
                      onChange={(e) => setItemForm({ ...itemForm, unit_price: e.target.value })}
                      required
                    />
                  </Col>
                  <Col xs={12}>
                    <Button type="submit" size="sm" variant="outline-primary">
                      Tambah Item
                    </Button>
                  </Col>
                </form>

                {(invoice.status === 'draft_proforma' || invoice.status === 'waiting_approval') && (
                  <form onSubmit={handleIssue} className="row g-2">
                    <Col sm={6}>
                      <Form.Control
                        size="sm"
                        placeholder="Nomor Faktur Pajak (opsional)"
                        value={taxInvoiceNumber}
                        onChange={(e) => setTaxInvoiceNumber(e.target.value)}
                      />
                    </Col>
                    <Col sm={6}>
                      <Button type="submit" size="sm" variant="success" className="w-100 fw-semibold">
                        Terbitkan Invoice Resmi
                      </Button>
                    </Col>
                  </form>
                )}
              </Card.Body>
            </Card>
          </Col>

          <Col lg={6}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Header className="bg-transparent border-bottom py-3">
                <h3 className="h6 fw-semibold mb-0">Catat Pembayaran Invoice</h3>
              </Card.Header>
              <Card.Body>
                <form onSubmit={handlePayment} className="row g-2 mb-3">
                  <Col sm={6}>
                    <Form.Control
                      size="sm"
                      type="date"
                      value={paymentForm.payment_date}
                      onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                      required
                    />
                  </Col>
                  <Col sm={6}>
                    <Form.Control
                      size="sm"
                      type="number"
                      step="0.01"
                      placeholder="Jumlah Bayar (Rp)"
                      value={paymentForm.amount_paid}
                      onChange={(e) => setPaymentForm({ ...paymentForm, amount_paid: e.target.value })}
                      required
                    />
                  </Col>
                  <Col sm={6}>
                    <Form.Control
                      size="sm"
                      value={paymentForm.payment_method}
                      onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                      required
                    />
                  </Col>
                  <Col sm={6}>
                    <Form.Control
                      size="sm"
                      placeholder="No. Bukti Potong PPh 23"
                      value={paymentForm.pph23_withholding_slip}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, pph23_withholding_slip: e.target.value })
                      }
                    />
                  </Col>
                  <Col xs={12}>
                    <Button type="submit" size="sm" variant="primary">
                      Simpan Pembayaran
                    </Button>
                  </Col>
                </form>

                <ListGroup variant="flush" className="small">
                  {invoice.payments?.map((pay) => (
                    <ListGroup.Item key={pay.id} className="px-0 d-flex justify-content-between">
                      <div>
                        <strong>{formatIdr(pay.amount_paid)}</strong>{' '}
                        <span className="text-body-secondary">({pay.payment_method})</span>
                      </div>
                      <span className="text-body-secondary">{pay.payment_date}</span>
                    </ListGroup.Item>
                  ))}
                  {(!invoice.payments || invoice.payments.length === 0) && (
                    <ListGroup.Item className="px-0 text-body-secondary">
                      Belum ada pembayaran tercatat.
                    </ListGroup.Item>
                  )}
                </ListGroup>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </>
  );
}
