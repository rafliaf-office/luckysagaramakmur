import { Button } from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import { getParentBreadcrumb } from './AppBreadcrumb';

export default function BackButton({
  fallbackTo = '/dashboard',
  fallbackLabel = 'Kembali',
  size = 'sm',
  variant = 'outline-secondary',
  className = '',
  children,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const parent = getParentBreadcrumb(pathname);
  const targetTo = parent?.to || fallbackTo;
  const label = parent?.label ? `Kembali ke ${parent.label}` : fallbackLabel;

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={() => navigate(targetTo)}
    >
      {children ?? (
        <>
          <i className="bi bi-arrow-left me-1" aria-hidden="true" />
          {label}
        </>
      )}
    </Button>
  );
}
