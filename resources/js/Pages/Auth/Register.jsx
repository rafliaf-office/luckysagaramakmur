import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Button, Card, Col, Container, InputGroup, Row, Spinner } from 'react-bootstrap';
import BrandLogo from '../../components/BrandLogo';
import ThemeToggle from '../../components/ThemeToggle';

export default function Register({ appName = 'PBM Dashboard' }) {
  const [showPassword, setShowPassword] = useState(false);
  const { data, setData, post, processing, errors } = useForm({
    name: '',
    email: '',
    password: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    post('/register');
  };

  return (
    <>
      <Head title={`Daftar — ${appName}`} />
      <div className="min-vh-100 d-flex flex-column justify-content-center py-4">
        <div className="position-fixed top-0 end-0 p-3">
          <ThemeToggle />
        </div>

        <Container>
          <Row className="justify-content-center">
            <Col xs={12} sm={10} md={7} lg={5} xl={4}>
              <div className="text-center mb-4">
                <BrandLogo size="lg" alt="Logo PBM LSM" className="mb-3" />
                <h1 className="h4 fw-bold mb-1">Buat Akun Baru</h1>
                <p className="text-body-secondary small mb-0">Daftar untuk mengakses {appName}</p>
              </div>

              <Card className="border-0 shadow-sm">
                <Card.Body className="p-4">
                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label htmlFor="full-name" className="form-label fw-medium">
                        Nama Lengkap
                      </label>
                      <input
                        id="full-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        enterKeyHint="next"
                        required
                        className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                        placeholder="Nama lengkap Anda"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                      />
                      {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                    </div>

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
                      {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                    </div>

                    <div className="mb-4">
                      <label htmlFor="new-password" className="form-label fw-medium">
                        Kata Sandi
                      </label>
                      <InputGroup>
                        <input
                          id="new-password"
                          name="password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          enterKeyHint="done"
                          minLength={8}
                          required
                          className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                          placeholder="Minimal 8 karakter"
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

                    <Button type="submit" variant="primary" className="w-100 fw-semibold" disabled={processing}>
                      {processing ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                          Mendaftarkan...
                        </>
                      ) : (
                        'Buat Akun'
                      )}
                    </Button>
                  </form>
                </Card.Body>
              </Card>

              <p className="text-center small text-body-secondary mt-3 mb-0">
                Sudah punya akun?{' '}
                <Link href="/login" className="fw-semibold text-decoration-none">
                  Masuk di sini
                </Link>
              </p>
            </Col>
          </Row>
        </Container>
      </div>
    </>
  );
}
