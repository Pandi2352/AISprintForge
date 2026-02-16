import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { cn } from '@/utils';
import type { GitHubIssue } from '@/types';

interface IssuesTableProps {
  issues: GitHubIssue[];
}

const filters: Array<{ label: string; value: string }> = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'Closed', value: 'closed' },
];

const stateBadge: Record<string, string> = {
  open: 'bg-green-100 text-green-700',
  closed: 'bg-purple-100 text-purple-700',
};

export function IssuesTable({ issues }: IssuesTableProps) {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all' ? issues : issues.filter((i) => i.state === filter);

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
                ({issues.filter((i) => i.state === f.value).length})
              </span>
            )}
          </button>
        ))}
        <span className="ml-auto text-xs text-gray-400">
          {filtered.length} issue{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50">
            <tr>
              <th className="px-4 py-3 font-medium text-gray-600">#</th>
              <th className="px-4 py-3 font-medium text-gray-600">Title</th>
              <th className="px-4 py-3 font-medium text-gray-600">State</th>
              <th className="px-4 py-3 font-medium text-gray-600">Labels</th>
              <th className="px-4 py-3 font-medium text-gray-600">Assignees</th>
              <th className="px-4 py-3 font-medium text-gray-600">Created</th>
              <th className="px-4 py-3 font-medium text-gray-600">Closed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  No issues match this filter.
                </td>
              </tr>
            ) : (
              filtered.map((issue) => (
                <tr key={issue.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-gray-500">
                    {issue.number}
                  </td>
                  <td className="px-4 py-3">
                    <a
                      href={issue.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-gray-900 hover:text-primary"
                    >
                      {issue.title}
                      <ExternalLink className="h-3 w-3 shrink-0 text-gray-400" />
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-semibold',
                        stateBadge[issue.state] ?? 'bg-gray-100 text-gray-600',
                      )}
                    >
                      {issue.state}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {issue.labels.map((label) => (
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
                      {issue.assignees.map((a) => (
                        <span
                          key={a}
                          className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {new Date(issue.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {issue.closedAt
                      ? new Date(issue.closedAt).toLocaleDateString()
                      : '—'}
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
