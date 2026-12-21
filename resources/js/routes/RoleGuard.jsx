import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RoleGuard({ roles = [], children }) {
  const { hasRole } = useAuth();
  const location = useLocation();

  if (!hasRole(roles)) {
    return <Navigate to="/unauthorized" state={{ from: location, requiredRoles: roles }} replace />;
  }

  return children ?? <Outlet />;
}
