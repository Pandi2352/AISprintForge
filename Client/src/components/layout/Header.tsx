import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FolderGit2 } from 'lucide-react';
import { ROUTES } from '@/constants';
import { env } from '@/config/env';
import { cn } from '@/utils';
import { useAuth } from '@/hooks';
import { AnimatedLogo } from '@/components/common/AnimatedLogo';
import { useSelectedProject } from '@/lib';

export function Header() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const selectedProject = useSelectedProject();

  const navLinks = [
    { to: ROUTES.DASHBOARD, label: 'Dashboard' },
    { to: ROUTES.DOCUMENTS, label: 'Documents' },
    { to: ROUTES.REPORTS, label: 'Reports' },
    { to: ROUTES.INTEGRATIONS, label: 'Integrations' },
    { to: ROUTES.SETTINGS, label: 'Settings' },
  ];

  const handleLogout = () => {
    logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to={ROUTES.HOME} className="flex items-center gap-2 text-xl font-bold text-primary">
          <AnimatedLogo size={32} />
          {env.APP_NAME}
        </Link>

        <nav className="flex items-center gap-6">
          {isAuthenticated && selectedProject && (
            <Link
              to={ROUTES.PROJECT_PICKER}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:border-primary hover:text-primary"
              title="Switch Project"
            >
              <FolderGit2 className="h-3.5 w-3.5" />
              <span className="max-w-[140px] truncate">{selectedProject.project.fullName}</span>
            </Link>
          )}

          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cn(
                  'text-sm font-medium transition-colors hover:text-primary',
                  isActive ? 'text-primary' : 'text-gray-600',
                )
              }
            >
              {link.label}
            </NavLink>
          ))}

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-700">{user?.name}</span>
              <button
                onClick={handleLogout}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              to={ROUTES.LOGIN}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-dark"
            >
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
