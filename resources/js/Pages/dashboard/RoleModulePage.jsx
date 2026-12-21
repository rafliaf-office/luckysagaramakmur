import { useEffect, useState } from 'react';
import { Alert, Badge, Card, Spinner } from 'react-bootstrap';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { getRoleMeta } from '../../utils/roleRedirect';

export default function RoleModulePage({ moduleKey }) {
  const { user } = useAuth();
  const [moduleData, setModuleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const roleMeta = getRoleMeta(user?.role);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');

    api
      .get(`/modules/${moduleKey}`)
      .then((response) => {
        if (active) {
          setModuleData(response.data?.data ?? null);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err?.response?.data?.message || 'Gagal memuat data modul.');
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
  }, [moduleKey]);

  if (loading) {
    return (
      <div className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <Alert variant="danger" role="alert">
        {errorMsg}
      </Alert>
    );
  }

  return (
    <Card className="border-0 shadow-sm">
      <Card.Body className="p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <h2 className="h4 fw-bold mb-0">{moduleData?.title}</h2>
          <Badge bg={roleMeta.badge}>{roleMeta.label}</Badge>
        </div>
        <p className="text-body-secondary mb-3">{moduleData?.summary}</p>
        <div className="small text-body-secondary">
          Endpoint terverifikasi oleh Sanctum + <code>RoleMiddleware</code>: <code>/api/modules/{moduleKey}</code>
        </div>
      </Card.Body>
    </Card>
  );
}
