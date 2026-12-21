import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Alert, Button, Card, Col, Container, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import BrandLogo from '../../components/BrandLogo';
import ThemeToggle from '../../components/ThemeToggle';

export default function Login({ appName = 'PBM Dashboard' }) {
  const [showPassword, setShowPassword] = useState(false);
  const { data, setData, post, processing, errors } = useForm({
    email: '',
    password: '',
    remember: false,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    post('/login');
  };

  return (
    <>
      <Head title={`Masuk — ${appName}`} />
      <div className="min-vh-100 d-flex flex-column justify-content-center py-4">
        <div className="position-fixed top-0 end-0 p-3">
          <ThemeToggle />
        </div>

        <Container>
          <Row className="justify-content-center">
            <Col xs={12} sm={10} md={7} lg={5} xl={4}>
              <div className="text-center mb-4">
                <BrandLogo size="lg" alt="Logo PBM LSM" className="mb-3" />
                <h1 className="h4 fw-bold mb-1">{appName}</h1>
                <p className="text-body-secondary small mb-0">Masuk ke akun Anda untuk membuka dashboard</p>
              </div>

              <Card className="border-0 shadow-sm">
                <Card.Body className="p-4">
                  {errors.email && (
                    <Alert variant="danger" className="py-2 small">
                      {errors.email}
                    </Alert>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label htmlFor="email" className="form-label fw-medium">
                        Email
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="username"
                        spellCheck={false}
                        enterKeyHint="next"
                        required
                        className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                        placeholder="nama@contoh.com"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                      />
                    </div>

                    <div className="mb-3">
                      <label htmlFor="current-password" className="form-label fw-medium">
                        Kata Sandi
                      </label>
                      <InputGroup>
                        <input
                          id="current-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          enterKeyHint="done"
                          required
                          className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                          placeholder="Masukkan kata sandi"
                          value={data.password}
                          onChange={(e) => setData('password', e.target.value)}
                        />
                        <Button
                          variant="outline-secondary"
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        >
                          <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
                        </Button>
                      </InputGroup>
                      {errors.password && <div className="text-danger small mt-1">{errors.password}</div>}
                    </div>

                    <div className="mb-4">
                      <Form.Check
                        id="remember"
                        name="remember"
                        type="checkbox"
                        label="Ingat saya"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                      />
                    </div>

                    <Button type="submit" variant="primary" className="w-100 fw-semibold" disabled={processing}>
                      {processing ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                          Memproses...
                        </>
                      ) : (
                        'Masuk'
                      )}
                    </Button>
                  </form>
                </Card.Body>
              </Card>

              <Card className="border-0 bg-body-secondary mt-3">
                <Card.Body className="py-2 px-3 small text-body-secondary">
                  <div className="fw-semibold text-body mb-1">Akun Demo:</div>
                  <div>
                    Email: <code>test@example.com</code> &middot; Sandi: <code>password</code>
                  </div>
                </Card.Body>
              </Card>

              <p className="text-center small text-body-secondary mt-3 mb-0">
                Belum punya akun?{' '}
                <Link href="/register" className="fw-semibold text-decoration-none">
                  Daftar sekarang
                </Link>
              </p>
            </Col>
          </Row>
        </Container>
      </div>
    </>
  );
}
