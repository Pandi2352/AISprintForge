import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/constants';
import { useAuth } from '@/hooks';
import { getSelectedIntegrationProject } from '@/lib';

const PROJECT_PICKER_BYPASS_PREFIXES = [
  ROUTES.PROJECT_PICKER,
  '/integrations',
  ROUTES.SETTINGS,
];

export function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location.pathname }} replace />;
  }

  const hasProject = !!getSelectedIntegrationProject();
  const isBypassPath = PROJECT_PICKER_BYPASS_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix),
  );

  if (!hasProject && !isBypassPath) {
    return <Navigate to={ROUTES.PROJECT_PICKER} replace />;
  }

  return <Outlet />;
}
