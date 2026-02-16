import { useState } from 'react';
import {
  GitPullRequest,
  ChevronDown,
  ChevronRight,
  GitCommit,
  Users,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/utils';
import type { GitHubPullRequest } from '@/types';

interface PullRequestsTableProps {
  prs: GitHubPullRequest[];
}

const filters: Array<{ label: string; value: string }> = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'Merged', value: 'merged' },
  { label: 'Closed', value: 'closed' },
];

const stateBadge: Record<string, string> = {
  open: 'bg-green-100 text-green-700',
  merged: 'bg-purple-100 text-purple-700',
  closed: 'bg-red-100 text-red-700',
};

export function PullRequestsTable({ prs }: PullRequestsTableProps) {
  const [filter, setFilter] = useState('all');

  const filtered = filter === 'all' ? prs : prs.filter((pr) => pr.state === filter);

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
                ({prs.filter((pr) => pr.state === f.value).length})
              </span>
            )}
          </button>
        ))}
        <span className="ml-auto text-xs text-gray-400">
          {filtered.length} PR{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-gray-200 px-4 py-8 text-center text-gray-400">
            No pull requests match this filter.
          </div>
        ) : (
          filtered.map((pr) => <PRRow key={pr.id} pr={pr} />)
        )}
      </div>
    </div>
  );
}

function PRRow({ pr }: { pr: GitHubPullRequest }) {
  const [expanded, setExpanded] = useState(false);
  const hasCommits = (pr.commits?.length ?? 0) > 0;

  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <div className="flex items-start gap-2 p-3">
        <GitPullRequest className="mt-0.5 h-4 w-4 shrink-0 text-purple-500" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <a
              href={pr.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 truncate text-sm font-medium text-gray-900 hover:text-primary"
            >
              #{pr.number} {pr.title}
              <ExternalLink className="h-3 w-3 shrink-0 text-gray-400" />
            </a>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                stateBadge[pr.state] ?? 'bg-gray-100 text-gray-600',
              )}
            >
              {pr.state}
            </span>
            {(pr.commitCount ?? 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                <GitCommit className="h-3 w-3" />
                {pr.commitCount}
              </span>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
            <span>by {pr.author}</span>
            {pr.mergedBy && pr.mergedBy !== pr.author && (
              <span>merged by {pr.mergedBy}</span>
            )}
            {pr.mergedAt && (
              <span>&middot; {new Date(pr.mergedAt).toLocaleDateString()}</span>
            )}
            {pr.sourceBranch && pr.targetBranch && (
              <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-gray-400">
                {pr.sourceBranch} <ArrowRight className="h-2.5 w-2.5" /> {pr.targetBranch}
              </span>
            )}
          </div>

          {(pr.additions !== undefined || pr.deletions !== undefined) && (
            <div className="mt-1 flex items-center gap-2 text-[10px]">
              {pr.additions !== undefined && (
                <span className="font-medium text-green-600">+{pr.additions}</span>
              )}
              {pr.deletions !== undefined && (
                <span className="font-medium text-red-600">-{pr.deletions}</span>
              )}
              {pr.changedFiles !== undefined && (
                <span className="text-gray-400">{pr.changedFiles} files</span>
              )}
            </div>
          )}

          {(pr.reviewers?.length ?? 0) > 0 && (
            <div className="mt-1 flex items-center gap-1 text-[10px] text-gray-500">
              <Users className="h-3 w-3" />
              <span>Reviewers: {pr.reviewers!.join(', ')}</span>
            </div>
          )}

          {pr.labels.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {pr.labels.map((label) => (
                <span
                  key={label}
                  className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-600"
                >
                  {label}
                </span>
              ))}
            </div>
          )}
        </div>

        {hasCommits && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-0.5 shrink-0 rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {expanded && hasCommits && (
        <div className="border-t border-gray-100 px-3 py-2">
          <p className="mb-1 text-[10px] font-semibold uppercase text-gray-400">Commits</p>
          <ul className="space-y-1">
            {pr.commits!.slice(0, 10).map((commit) => (
              <li
                key={commit.sha}
                className="flex items-start gap-2 text-xs text-gray-600"
              >
                <code className="mt-0.5 shrink-0 text-[10px] text-gray-400">
                  {commit.sha.slice(0, 7)}
                </code>
                <span className="min-w-0 flex-1 truncate">{commit.message.split('\n')[0]}</span>
                <span className="shrink-0 text-[10px] text-gray-400">{commit.author}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
