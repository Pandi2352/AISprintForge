import { Link } from 'react-router-dom';
import { Circle } from 'lucide-react';
import type { Integration } from '@/constants/integrations';
import { IntegrationIcon } from './IntegrationIcon';

function StatusBadge({ status }: { status: Integration['status'] }) {
  switch (status) {
    case 'connected':
      return (
        <div className="flex items-center text-sm">
          <Circle className="mr-2 h-2 w-2 fill-green-500 text-green-500" />
          <span className="font-medium text-green-700">Connected</span>
        </div>
      );
    case 'not-connected':
      return (
        <div className="flex items-center text-sm">
          <Circle className="mr-2 h-2 w-2 fill-gray-400 text-gray-400" />
          <span className="font-medium text-gray-500">Not Connected</span>
        </div>
      );
    case 're-auth-required':
      return (
        <div className="flex items-center text-sm">
          <span className="mr-2 text-orange-600">{'\u26A0'}</span>
          <span className="font-medium text-orange-700">Re-auth Required</span>
        </div>
      );
  }
}

function ActionLabel({ status }: { status: Integration['status'] }) {
  const base = 'rounded-lg px-5 py-2 text-sm font-semibold transition-colors';
  switch (status) {
    case 'connected':
      return <span className={`${base} bg-blue-50 text-primary group-hover:bg-blue-100`}>Configure</span>;
    case 'not-connected':
      return <span className={`${base} bg-primary text-white group-hover:bg-primary-dark`}>Connect</span>;
    case 're-auth-required':
      return <span className={`${base} bg-primary text-white group-hover:bg-primary-dark`}>Reconnect</span>;
  }
}

export function IntegrationCard({ integration }: { integration: Integration }) {
  return (
    <Link
      to={`/integrations/setup/${integration.id}`}
      className="group block rounded-xl border border-gray-200 bg-white p-6 hover:shadow-lg transition-shadow"
    >
      <div className="mb-4 flex items-start justify-between">
        <div className={`flex h-14 w-14 items-center justify-center rounded-lg ${integration.iconBg}`}>
          <IntegrationIcon name={integration.name} />
        </div>
        {integration.badge && (
          <span
            className={`rounded px-2.5 py-1 text-xs font-bold ${
              integration.badge === 'POPULAR'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-purple-100 text-purple-700'
            }`}
          >
            {integration.badge}
          </span>
        )}
      </div>
      <h3 className="mb-2 text-lg font-bold text-gray-900">{integration.name}</h3>
      <p className="mb-4 min-h-[60px] text-sm text-gray-600">{integration.description}</p>
      <div className="flex items-center justify-between">
        <StatusBadge status={integration.status} />
        <ActionLabel status={integration.status} />
      </div>
    </Link>
  );
}
