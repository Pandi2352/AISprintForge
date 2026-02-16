import { Link } from 'react-router-dom';
import { FileText, FolderGit2, BarChart3, Link2 } from 'lucide-react';
import { ROUTES } from '@/constants';

const actions = [
  { to: ROUTES.DOCUMENTS, icon: FileText, label: 'Generate Docs', color: 'text-indigo-500' },
  { to: ROUTES.INTEGRATED_REPOS, icon: FolderGit2, label: 'Select Project', color: 'text-emerald-500' },
  { to: ROUTES.REPORTS, icon: BarChart3, label: 'View Reports', color: 'text-amber-500' },
  { to: ROUTES.INTEGRATIONS, icon: Link2, label: 'Integrations', color: 'text-primary' },
];

export function QuickActions() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {actions.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className="flex flex-col items-center gap-2 rounded-lg border border-gray-100 p-4 transition-colors hover:border-primary/30 hover:bg-blue-50"
          >
            <a.icon className={`h-6 w-6 ${a.color}`} />
            <span className="text-xs font-medium text-gray-700">{a.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
