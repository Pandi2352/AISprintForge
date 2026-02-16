import { useState } from 'react';
import { cn } from '@/utils';
import type { SprintItem, SprintItemStatus } from '@/types';

interface SprintItemsTableProps {
  items: SprintItem[];
}

const filters: Array<{ label: string; value: SprintItemStatus | 'all' }> = [
  { label: 'All', value: 'all' },
  { label: 'Planned', value: 'planned' },
  { label: 'Done', value: 'done' },
  { label: 'Carryover', value: 'carryover' },
];

const statusBadge: Record<SprintItemStatus, string> = {
  planned: 'bg-blue-100 text-blue-700',
  done: 'bg-green-100 text-green-700',
  carryover: 'bg-amber-100 text-amber-700',
};

export function SprintItemsTable({ items }: SprintItemsTableProps) {
  const [filter, setFilter] = useState<SprintItemStatus | 'all'>('all');

  const filtered = filter === 'all' ? items : items.filter((i) => i.status === filter);

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium transition-colors',
              filter === f.value
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
            )}
          >
            {f.label}
            {f.value !== 'all' && (
              <span className="ml-1">
                ({items.filter((i) => i.status === f.value).length})
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-600">#</th>
              <th className="px-4 py-3 font-medium text-gray-600">Title</th>
              <th className="px-4 py-3 font-medium text-gray-600">Status</th>
              <th className="px-4 py-3 font-medium text-gray-600">Labels</th>
              <th className="px-4 py-3 font-medium text-gray-600">Assignees</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  No items match this filter.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-gray-500">
                    {item.issueNumber}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {item.title}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-semibold',
                        statusBadge[item.status],
                      )}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {item.labels.map((label) => (
                        <span
                          key={label}
                          className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-600"
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {item.assignees.map((a) => (
                        <span
                          key={a}
                          className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
