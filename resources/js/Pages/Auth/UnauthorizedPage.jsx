import { Badge, Button, Card, Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import BrandLogo from '../../components/BrandLogo';
import ThemeToggle from '../../components/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { getHomeRouteForRole, getRoleMeta } from '../../utils/roleRedirect';

export default function UnauthorizedPage() {
  const { user, logout } = useAuth();
  const roleMeta = getRoleMeta(user?.role);
  const homePath = getHomeRouteForRole(user?.role);

  return (
    <div className="min-vh-100 d-flex flex-column justify-content-center py-4">
      <div className="position-fixed top-0 end-0 p-3">
        <ThemeToggle />
      </div>

      <Container>
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={7} lg={5}>
            <Card className="border-0 shadow-sm text-center">
              <Card.Body className="p-4 p-md-5">
                <BrandLogo size="lg" alt="Logo PBM LSM" className="mb-3" />
                <div className="display-6 fw-bold text-danger mb-2">403</div>
                <h1 className="h4 fw-bold mb-2">Akses Ditolak</h1>
                <p className="text-body-secondary mb-3">
                  Halaman atau modul ini tidak tersedia untuk peran akun Anda saat ini.
                </p>

                {user && (
                  <div className="mb-4 small text-body-secondary">
                    Masuk sebagai <strong>{user.name}</strong> ({' '}
                    <Badge bg={roleMeta.badge}>{roleMeta.label}</Badge> )
                  </div>
                )}

                <div className="d-flex flex-wrap justify-content-center gap-2">
                  <Button as={Link} to={homePath} variant="primary">
                    <i className="bi bi-house-door-fill me-2" aria-hidden="true" />
                    Kembali ke Beranda Role
                  </Button>
                  <Button type="button" variant="outline-danger" onClick={logout}>
                    <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                    Keluar
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
}
