import { useState } from 'react';
import { Alert, Badge, Button, Form, ListGroup, Modal, Spinner } from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from '../../components/BrandLogo';
import ThemeToggle from '../../components/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { DEMO_ACCOUNTS, getHomeRouteForRole, getRoleMeta } from '../../utils/roleRedirect';

export default function LoginPage() {
  const { login, authNotice, clearAuthNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isFormComplete = email.trim() !== '' && password.trim() !== '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormComplete || submitting) {
      return;
    }

    setErrorMsg('');
    setForgotNotice(false);
    clearAuthNotice();
    setSubmitting(true);

    try {
      const user = await login({ email: email.trim(), password, remember });
      const fromPath = location.state?.from?.pathname;
      const target =
        fromPath && !['/login', '/unauthorized'].includes(fromPath)
          ? fromPath
          : getHomeRouteForRole(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      const status = err?.response?.status;
      if (status === 429) {
        setErrorMsg('Terlalu banyak percobaan login gagal. Silakan coba lagi dalam 1 menit.');
      } else {
        setErrorMsg(
          err?.response?.data?.message || 'Gagal masuk. Periksa kembali email dan kata sandi Anda.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setErrorMsg('');
    setForgotNotice(false);
    clearAuthNotice();
    setShowDemoModal(false);
  };

  return (
    <div className="login-split-shell">
      <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 20 }}>
        <ThemeToggle iconOnly />
      </div>

      {/* Left Panel: Login Form */}
      <section className="login-form-panel">
        <div className="login-form-inner">
          <div className="d-flex align-items-center gap-2 mb-4">
            <BrandLogo size="sm" alt="Logo PBM LSM" />
            <span className="fw-bold text-uppercase small" style={{ letterSpacing: '0.06em' }}>
              PBM LSM
            </span>
          </div>

          <h1 className="h3 fw-bold mb-1">Masuk Akun</h1>
          <p className="text-body-secondary small mb-4">
            Sistem Operasional PBM.{' '}
            <button
              type="button"
              onClick={() => setShowDemoModal(true)}
              className="btn btn-link btn-sm p-0 align-baseline text-decoration-none"
            >
              Pilih akun demo
            </button>
          </p>

          {(errorMsg || authNotice) && (
            <Alert variant="danger" role="alert" className="py-2 small d-flex align-items-start gap-2 mb-3">
              <i className="bi bi-exclamation-triangle-fill flex-shrink-0 mt-1" aria-hidden="true" />
              <span>{errorMsg || authNotice}</span>
            </Alert>
          )}

          {forgotNotice && (
            <Alert
              variant="info"
              dismissible
              onClose={() => setForgotNotice(false)}
              className="py-2 small mb-3"
            >
              Silakan hubungi <strong>Superadmin</strong> untuk reset kata sandi akun Anda.
            </Alert>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="email" className="form-label small fw-semibold mb-2">
                Email <span className="text-danger" aria-hidden="true">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                required
                className="form-control login-input"
                placeholder="Masukkan email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label htmlFor="current-password" className="form-label small fw-semibold mb-2">
                Kata Sandi <span className="text-danger" aria-hidden="true">*</span>
              </label>
              <div className="position-relative">
                <input
                  id="current-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  enterKeyHint="done"
                  required
                  className="form-control login-input pe-5"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                  <i className={`bi ${showPassword ? 'bi-eye' : 'bi-eye-slash'}`} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-4 small">
              <button
                type="button"
                onClick={() => setForgotNotice(true)}
                className="btn btn-link btn-sm p-0 text-decoration-none"
              >
                Lupa Kata Sandi
              </button>
              <Form.Check
                id="remember"
                name="remember"
                type="checkbox"
                label="Ingat saya"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="mb-0 text-body-secondary"
              />
            </div>

            <Button
              type="submit"
              className="rounded-pill login-submit-btn"
              disabled={!isFormComplete || submitting}
            >
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                  Memproses...
                </>
              ) : (
                'Masuk'
              )}
            </Button>
          </form>
        </div>
      </section>

      {/* Right Panel: Maritime Port Illustration */}
      <aside className="login-visual-panel d-none d-lg-flex" aria-hidden="true">
        <img src="/images/login-maritime.jpg" alt="Ilustrasi Kapal dan Pelabuhan PBM" />
      </aside>

      {/* Popup Modal: Pilih Akun Demo */}
      <Modal show={showDemoModal} onHide={() => setShowDemoModal(false)} centered animation>
        <Modal.Header closeButton>
          <Modal.Title className="h5 d-flex align-items-center gap-2">
            <i className="bi bi-people-fill text-primary" aria-hidden="true" />
            <span>Pilih Akun Demo (7 Role PBM)</span>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          <div className="px-3 py-2 bg-body-tertiary border-bottom small d-flex justify-content-between align-items-center">
            <span className="text-body-secondary">Klik salah satu akun untuk mengisi form otomatis</span>
            <span>
              Sandi: <code>password123</code>
            </span>
          </div>
          <ListGroup variant="flush">
            {DEMO_ACCOUNTS.map((acc) => {
              const meta = getRoleMeta(acc.role);
              return (
                <ListGroup.Item
                  key={acc.email}
                  action
                  type="button"
                  onClick={() => fillDemoAccount(acc.email)}
                  className="d-flex justify-content-between align-items-center gap-2 py-2 px-3"
                >
                  <div className="min-w-0">
                    <div className="fw-semibold small">{meta.label}</div>
                    <div className="text-body-secondary small text-truncate">{acc.email}</div>
                  </div>
                  <Badge bg={meta.badge}>{acc.role}</Badge>
                </ListGroup.Item>
              );
            })}
          </ListGroup>
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="outline-secondary" size="sm" onClick={() => setShowDemoModal(false)}>
            Tutup
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
