import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Col, Form, ProgressBar, Row, Spinner } from 'react-bootstrap';
import AppPagination from '../../components/AppPagination';
import Table from '../../components/SortableTable';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { formatIdr, formatNumber } from '../../utils/format';
import { getRoleMeta } from '../../utils/roleRedirect';

export default function DashboardOverviewPage() {
  const { user, storageMode } = useAuth();
  const roleMeta = getRoleMeta(user?.role);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [voyagePage, setVoyagePage] = useState(1);
  const [voyagePerPage, setVoyagePerPage] = useState(5);
  const [manifestPage, setManifestPage] = useState(1);
  const [manifestPerPage, setManifestPerPage] = useState(5);

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/summary')
      .then((res) => {
        if (active) {
          setData(res.data?.data ?? null);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err?.response?.data?.message || 'Gagal memuat ringkasan dashboard.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (errorMsg) {
    return <Alert variant="danger">{errorMsg}</Alert>;
  }

  const stats = data?.stats ?? {};
  const shrinkageAlerts = data?.shrinkage_alerts ?? [];
  const voyages = data?.voyages ?? [];
  const manifests = data?.manifests ?? [];

  return (
    <>
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <h2 className="h5 fw-bold mb-0">Selamat datang, {user?.name}</h2>
              <Badge bg={roleMeta.badge}>{roleMeta.label}</Badge>
            </div>
            <p className="text-body-secondary small mb-0">{roleMeta.description}</p>
          </div>
          <div className="text-md-end small text-body-secondary">
            <div>
              Mode Sesi:{' '}
              <strong>
                {storageMode === 'local' ? 'localStorage (Ingat Saya)' : 'sessionStorage (Tab Terisolasi)'}
              </strong>
            </div>
            <div>Timezone: Asia/Jakarta (WIB)</div>
          </div>
        </Card.Body>
      </Card>

      {shrinkageAlerts.length > 0 && (
        <Alert variant="danger" className="d-flex align-items-start gap-2 shadow-sm">
          <i className="bi bi-exclamation-octagon-fill fs-5 flex-shrink-0 mt-1" aria-hidden="true" />
          <div>
            <div className="fw-bold">Peringatan Susut Curah (&gt; 0,5%) Terdeteksi!</div>
            <ul className="mb-0 ps-3 small mt-1">
              {shrinkageAlerts.map((item) => (
                <li key={item.id}>
                  <Link to={`/manifests/${item.id}`} className="alert-link">
                    {item.vessel_name} ({item.bl_number})
                  </Link>
                  : Susut {formatNumber(item.shrinkage?.shrinkage_pct, 2)}% (
                  {formatNumber(item.shrinkage?.diff_mt, 3)} MT dari target {formatNumber(item.shrinkage?.target_mt, 3)} MT)
                </li>
              ))}
            </ul>
          </div>
        </Alert>
      )}

      <Row xs={1} sm={2} xl={4} className="g-3 mb-4">
        <Col>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body className="d-flex justify-content-between align-items-start">
              <div>
                <div className="text-body-secondary small mb-1">Kapal Aktif</div>
                <div className="fs-3 fw-bold">{formatNumber(stats.active_voyages)}</div>
                <small className="text-body-secondary">Jadwal s.d. Bekerja</small>
              </div>
              <span className="kpi-icon-box bg-primary-subtle text-primary">
                <i className="bi bi-compass-fill" aria-hidden="true" />
              </span>
            </Card.Body>
          </Card>
        </Col>

        <Col>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body className="d-flex justify-content-between align-items-start">
              <div>
                <div className="text-body-secondary small mb-1">Alert Dokumen Wajib</div>
                <div className={`fs-3 fw-bold ${stats.doc_alerts > 0 ? 'text-danger' : 'text-success'}`}>
                  {formatNumber(stats.doc_alerts)}
                </div>
                <small className="text-body-secondary">Kurang / Ditolak / Expired</small>
              </div>
              <span
                className={`kpi-icon-box ${
                  stats.doc_alerts > 0 ? 'bg-danger-subtle text-danger' : 'bg-success-subtle text-success'
                }`}
              >
                <i className="bi bi-file-earmark-check-fill" aria-hidden="true" />
              </span>
            </Card.Body>
          </Card>
        </Col>

        <Col>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body className="d-flex justify-content-between align-items-start">
              <div>
                <div className="text-body-secondary small mb-1">Total Ritase Truk</div>
                <div className="fs-3 fw-bold">{formatNumber(stats.total_deliveries)}</div>
                <small className="text-body-secondary">Hari ini: {formatNumber(stats.total_deliveries_today)} rit</small>
              </div>
              <span className="kpi-icon-box bg-info-subtle text-info">
                <i className="bi bi-truck" aria-hidden="true" />
              </span>
            </Card.Body>
          </Card>
        </Col>

        <Col>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body className="d-flex justify-content-between align-items-start">
              <div>
                <div className="text-body-secondary small mb-1">Piutang Tagihan Netto</div>
                <div className="fs-4 fw-bold">{formatIdr(stats.outstanding_receivable)}</div>
                <small className="text-body-secondary">Setelah potongan PPh 23</small>
              </div>
              <span className="kpi-icon-box bg-success-subtle text-success">
                <i className="bi bi-cash-coin" aria-hidden="true" />
              </span>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="g-4">
        <Col lg={6}>
          {(() => {
            const totalVoyages = voyages.length;
            const totalVoyagePages = Math.max(1, Math.ceil(totalVoyages / voyagePerPage));
            const safeVoyagePage = Math.min(voyagePage, totalVoyagePages);
            const voyageStart = (safeVoyagePage - 1) * voyagePerPage;
            const paginatedVoyages = voyages.slice(voyageStart, voyageStart + voyagePerPage);

            return (
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <h3 className="h6 fw-semibold mb-0">Kunjungan Kapal &amp; Kelengkapan Dokumen</h3>
                    <Badge bg="secondary">{totalVoyages}</Badge>
                  </div>
                  <div className="d-flex align-items-center gap-2">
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
                    </Form.Select>
                    <Link to="/vessels" className="btn btn-outline-primary btn-sm">
                      Semua Kapal
                    </Link>
                  </div>
                </Card.Header>
                <Card.Body className="p-0">
                  <div className="table-responsive" tabIndex={0} role="region" aria-label="Kunjungan kapal terbaru">
                    <Table hover className="align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Kapal / Voyage</th>
                          <th>Status</th>
                          <th>Dokumen Wajib</th>
                          <th className="text-end">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedVoyages.map((v) => {
                          const c = v.completeness ?? {};
                          const voyageDetailUrl = v.vessel_id
                            ? `/vessels/${v.vessel_id}/voyages/${v.id}`
                            : `/voyages/${v.id}`;
                          return (
                            <tr key={v.id}>
                              <td>
                                <div className="fw-semibold">{v.vessel_name}</div>
                                <small className="text-body-secondary">
                                  Voyage {v.voyage_number} &middot; {v.berth_location || '-'}
                                </small>
                              </td>
                              <td>
                                <Badge bg="secondary">{String(v.status).toUpperCase()}</Badge>
                              </td>
                              <td style={{ minWidth: '150px' }}>
                                <div className="d-flex justify-content-between small mb-1">
                                  <span className="fw-medium">
                                    {c.verified}/{c.total} Lengkap
                                  </span>
                                  {c.missing_or_expired > 0 && (
                                    <Badge bg="danger">{c.missing_or_expired} Alert</Badge>
                                  )}
                                </div>
                                <ProgressBar
                                  now={c.percent ?? 0}
                                  variant={c.percent === 100 ? 'success' : 'warning'}
                                  style={{ height: '6px' }}
                                />
                              </td>
                              <td className="text-end">
                                <Link to={voyageDetailUrl} className="btn btn-sm btn-outline-secondary">
                                  Detail
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                        {paginatedVoyages.length === 0 && (
                          <tr>
                            <td colSpan={4} className="text-center text-body-secondary py-4">
                              Belum ada kunjungan kapal.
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
                      ariaLabel="Navigasi halaman kunjungan kapal"
                    />
                  </Card.Footer>
                )}
              </Card>
            );
          })()}
        </Col>

        <Col lg={6}>
          {(() => {
            const totalManifests = manifests.length;
            const totalManifestPages = Math.max(1, Math.ceil(totalManifests / manifestPerPage));
            const safeManifestPage = Math.min(manifestPage, totalManifestPages);
            const manifestStart = (safeManifestPage - 1) * manifestPerPage;
            const paginatedManifests = manifests.slice(manifestStart, manifestStart + manifestPerPage);

            return (
              <Card className="border-0 shadow-sm h-100">
                <Card.Header className="bg-transparent border-bottom py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <h3 className="h6 fw-semibold mb-0">Progress Muatan &amp; Pengiriman</h3>
                    <Badge bg="secondary">{totalManifests}</Badge>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <Form.Select
                      size="sm"
                      aria-label="Jumlah manifest per halaman"
                      style={{ width: 'auto' }}
                      value={manifestPerPage}
                      onChange={(e) => {
                        setManifestPerPage(Number(e.target.value));
                        setManifestPage(1);
                      }}
                    >
                      <option value={5}>5 / hal</option>
                      <option value={10}>10 / hal</option>
                      <option value={20}>20 / hal</option>
                    </Form.Select>
                    <Link to="/vessels" className="btn btn-outline-primary btn-sm">
                      Semua Manifest
                    </Link>
                  </div>
                </Card.Header>
                <Card.Body className="p-0">
                  <div className="table-responsive" tabIndex={0} role="region" aria-label="Progress manifest muatan">
                    <Table hover className="align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Komoditas / B/L</th>
                          <th>Profil</th>
                          <th>Target / Sisa</th>
                          <th className="text-end">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedManifests.map((m) => {
                          const manifestDetailUrl =
                            m.vessel_id && m.voyage_id
                              ? `/vessels/${m.vessel_id}/voyages/${m.voyage_id}/manifests/${m.id}`
                              : `/manifests/${m.id}`;
                          return (
                            <tr key={m.id}>
                              <td>
                                <div className="fw-semibold">{m.commodity_name}</div>
                                <small className="text-body-secondary">
                                  {m.bl_number} &middot; {m.vessel_name}
                                </small>
                              </td>
                              <td>
                                <Badge bg={m.handling_mode === 'bulk' ? 'warning' : 'info'}>
                                  {m.profile_code}
                                </Badge>
                              </td>
                              <td className="small">
                                <div>
                                  Target: <strong>{formatNumber(m.manifest_qty)} {m.unit_type}</strong>
                                </div>
                                <div>
                                  Sisa:{' '}
                                  <strong className={m.balance_qty > 0 ? 'text-primary' : 'text-success'}>
                                    {formatNumber(m.balance_qty)} {m.unit_type}
                                  </strong>
                                </div>
                              </td>
                              <td className="text-end">
                                <Link to={manifestDetailUrl} className="btn btn-sm btn-primary">
                                  Detail
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                        {paginatedManifests.length === 0 && (
                          <tr>
                            <td colSpan={4} className="text-center text-body-secondary py-4">
                              Belum ada manifest.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
                  </div>
                </Card.Body>
                {totalManifests > 0 && (
                  <Card.Footer className="bg-transparent border-top py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <small className="text-body-secondary">
                      Menampilkan {manifestStart + 1}&ndash;{Math.min(manifestStart + manifestPerPage, totalManifests)}{' '}
                      dari {totalManifests} manifest
                    </small>
                    <AppPagination
                      currentPage={safeManifestPage}
                      totalPages={totalManifestPages}
                      onPageChange={setManifestPage}
                      ariaLabel="Navigasi halaman progress manifest"
                    />
                  </Card.Footer>
                )}
              </Card>
            );
          })()}
        </Col>
      </Row>
    </>
  );
}
