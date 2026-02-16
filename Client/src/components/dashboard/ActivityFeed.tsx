import { Activity } from 'lucide-react';
import { formatDate } from '@/lib';

interface ActivityFeedProps {
  items: Array<{ id: string; message: string; time: string }>;
}

export function ActivityFeed({ items }: ActivityFeedProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <h3 className="mb-4 text-sm font-semibold text-gray-700">Recent Activity</h3>
        <p className="text-sm text-gray-400">No recent activity.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">Recent Activity</h3>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-3">
            <div className="mt-0.5 rounded-full bg-blue-50 p-1.5">
              <Activity className="h-3.5 w-3.5 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-gray-700">{item.message}</p>
              <p className="mt-0.5 text-xs text-gray-400">{formatDate(item.time)}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
