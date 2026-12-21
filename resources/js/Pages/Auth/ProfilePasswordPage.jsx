import { useState } from 'react';
import { Alert, Button, Card, Col, InputGroup, Row, Spinner } from 'react-bootstrap';
import api from '../../api/axios';

export default function ProfilePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await api.put('/auth/change-password', {
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      });

      setSuccessMsg(response.data?.message || 'Kata sandi berhasil diperbarui.');
      setCurrentPassword('');
      setPassword('');
      setPasswordConfirmation('');
    } catch (err) {
      const errors = err?.response?.data?.errors;
      if (errors) {
        setFieldErrors(errors);
      }
      setErrorMsg(
        err?.response?.data?.message || 'Gagal memperbarui kata sandi. Periksa kembali input Anda.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Row className="justify-content-center">
      <Col lg={7} xl={6}>
        <Card className="border-0 shadow-sm">
          <Card.Header className="bg-transparent border-bottom py-3">
            <h2 className="h5 fw-semibold mb-1">Ganti Kata Sandi</h2>
            <p className="text-body-secondary small mb-0">
              Perbarui kata sandi akun aktif Anda untuk menjaga keamanan akses sistem PBM.
            </p>
          </Card.Header>
          <Card.Body className="p-4">
            {errorMsg && (
              <Alert variant="danger" role="alert" className="py-2 small">
                <i className="bi bi-exclamation-triangle-fill me-2" aria-hidden="true" />
                {errorMsg}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label htmlFor="current-password" className="form-label fw-medium">
                  Kata Sandi Saat Ini <span className="text-danger" aria-hidden="true">*</span>
                </label>
                <InputGroup>
                  <input
                    id="current-password"
                    name="current_password"
                    type={showCurrent ? 'text' : 'password'}
                    autoComplete="current-password"
                    enterKeyHint="next"
                    required
                    aria-invalid={fieldErrors.current_password ? 'true' : 'false'}
                    className={`form-control pbm-input ${fieldErrors.current_password ? 'is-invalid' : ''}`}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline-secondary"
                    aria-pressed={showCurrent}
                    aria-label={showCurrent ? 'Sembunyikan kata sandi saat ini' : 'Tampilkan kata sandi saat ini'}
                    onClick={() => setShowCurrent((prev) => !prev)}
                  >
                    <i className={`bi ${showCurrent ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
                  </Button>
                </InputGroup>
                {fieldErrors.current_password && (
                  <div className="text-danger small mt-1">{fieldErrors.current_password[0]}</div>
                )}
              </div>

              <div className="mb-3">
                <label htmlFor="new-password" className="form-label fw-medium">
                  Kata Sandi Baru <span className="text-danger" aria-hidden="true">*</span>
                </label>
                <div id="new-password-help" className="form-text mt-0 mb-2">
                  Minimal 8 karakter; disarankan kombinasi huruf dan angka.
                </div>
                <InputGroup>
                  <input
                    id="new-password"
                    name="password"
                    type={showNew ? 'text' : 'password'}
                    autoComplete="new-password"
                    enterKeyHint="next"
                    minLength={8}
                    required
                    aria-describedby="new-password-help"
                    aria-invalid={fieldErrors.password ? 'true' : 'false'}
                    className={`form-control pbm-input ${fieldErrors.password ? 'is-invalid' : ''}`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="outline-secondary"
                    aria-pressed={showNew}
                    aria-label={showNew ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                    onClick={() => setShowNew((prev) => !prev)}
                  >
                    <i className={`bi ${showNew ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
                  </Button>
                </InputGroup>
                {fieldErrors.password && (
                  <div className="text-danger small mt-1">{fieldErrors.password[0]}</div>
                )}
              </div>

              <div className="mb-4">
                <label htmlFor="confirm-password" className="form-label fw-medium">
                  Konfirmasi Kata Sandi Baru <span className="text-danger" aria-hidden="true">*</span>
                </label>
                <input
                  id="confirm-password"
                  name="password_confirmation"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  enterKeyHint="done"
                  minLength={8}
                  required
                  className="form-control pbm-input"
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                />
              </div>

              <Button type="submit" variant="primary" className="fw-semibold" disabled={submitting}>
                {submitting ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />
                    Menyimpan...
                  </>
                ) : (
                  'Simpan Kata Sandi Baru'
                )}
              </Button>
            </form>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}
