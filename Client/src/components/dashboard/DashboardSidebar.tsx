import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Layers, ShieldAlert, Activity, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils';
import { ROUTES } from '@/constants';

const sidebarLinks = [
  { to: ROUTES.DASHBOARD, icon: LayoutDashboard, label: 'Overview', end: true },
  { to: ROUTES.INTEGRATED_REPOS, icon: Layers, label: 'Sprints', end: false },
  { to: ROUTES.REPORTS, icon: ShieldAlert, label: 'Risks', end: false },
  { to: ROUTES.REPORTS, icon: Activity, label: 'Activity', end: false },
];

export function DashboardSidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'shrink-0 border-r border-gray-200 bg-gray-50 transition-all duration-200',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      <div className="flex h-12 items-center justify-end px-3">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="rounded-md p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="space-y-1 px-2">
        {sidebarLinks.map((link) => (
          <NavLink
            key={link.label}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                collapsed && 'justify-center',
              )
            }
          >
            <link.icon className="h-5 w-5 shrink-0" />
            {!collapsed && <span>{link.label}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
