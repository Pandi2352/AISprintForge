import { useState } from 'react';
import { ExternalLink, AlertTriangle, Calendar } from 'lucide-react';
import { cn } from '@/utils';
import type { Milestone } from '@/types';

interface MilestonesListProps {
  milestones: Milestone[];
}

const filters: Array<{ label: string; value: string }> = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'Closed', value: 'closed' },
];

export function MilestonesList({ milestones }: MilestonesListProps) {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all' ? milestones : milestones.filter((m) => m.state === filter);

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
                ({milestones.filter((m) => m.state === f.value).length})
              </span>
            )}
          </button>
        ))}
        <span className="ml-auto text-xs text-gray-400">
          {filtered.length} milestone{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-200 px-4 py-8 text-center text-gray-400">
          No milestones match this filter.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((ms) => (
            <MilestoneCard key={ms.id} milestone={ms} />
          ))}
        </div>
      )}
    </div>
  );
}

function MilestoneCard({ milestone }: { milestone: Milestone }) {
  const total = milestone.openIssues + milestone.closedIssues;
  const progress = total > 0 ? Math.round((milestone.closedIssues / total) * 100) : 0;
  const isOverdue =
    milestone.state === 'open' &&
    milestone.dueOn &&
    new Date(milestone.dueOn) < new Date();

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-gray-900">
              {milestone.title}
            </h3>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                milestone.state === 'open'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-600',
              )}
            >
              {milestone.state}
            </span>
          </div>

          {milestone.description && (
            <p className="mt-1 line-clamp-2 text-xs text-gray-500">
              {milestone.description}
            </p>
          )}
        </div>

        {milestone.url && (
          <a
            href={milestone.url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {/* Progress bar */}
      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500',
              progress === 100 ? 'bg-emerald-500' : 'bg-blue-500',
            )}
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-[11px] font-semibold tabular-nums text-gray-500">
          {progress}%
        </span>
      </div>

      {/* Meta */}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500">
        <span>{milestone.closedIssues}/{total} issues closed</span>

        {milestone.dueOn && (
          <span className={cn('flex items-center gap-0.5', isOverdue && 'font-semibold text-red-600')}>
            {isOverdue && <AlertTriangle className="h-3 w-3" />}
            <Calendar className="h-3 w-3" />
            {new Date(milestone.dueOn).toLocaleDateString()}
          </span>
        )}

        {milestone.closedAt && (
          <span>Closed {new Date(milestone.closedAt).toLocaleDateString()}</span>
        )}
      </div>
    </div>
  );
}
