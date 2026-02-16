import { useState } from 'react';
import {
  GitPullRequest,
  Clock,
  ChevronDown,
  ChevronRight,
  GitCommit,
  Users,
  ArrowRight,
} from 'lucide-react';
import type { GitHubPullRequest } from '@/types';

interface MergedPRListProps {
  prs: GitHubPullRequest[];
  sprintEndDate: string;
}

export function MergedPRList({ prs, sprintEndDate }: MergedPRListProps) {
  const endTime = new Date(sprintEndDate).getTime();

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-gray-900">Merged Pull Requests</h3>
      {prs.length === 0 ? (
        <p className="text-sm text-gray-400">No merged PRs in this sprint.</p>
      ) : (
        <ul className="space-y-2">
          {prs.map((pr) => (
            <MergedPRItem key={pr.id} pr={pr} endTime={endTime} />
          ))}
        </ul>
      )}
    </div>
  );
}

function MergedPRItem({ pr, endTime }: { pr: GitHubPullRequest; endTime: number }) {
  const [expanded, setExpanded] = useState(false);
  const isLate = pr.mergedAt ? new Date(pr.mergedAt).getTime() > endTime : false;
  const hasCommits = (pr.commits?.length ?? 0) > 0;
  const hasDetails =
    hasCommits ||
    pr.mergedBy ||
    (pr.reviewers?.length ?? 0) > 0 ||
    pr.additions !== undefined;

  return (
    <li className="rounded-lg border border-gray-200 bg-white">
      <div className="flex items-start gap-2 p-3">
        <GitPullRequest className="mt-0.5 h-4 w-4 shrink-0 text-purple-500" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <a
              href={pr.url}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate text-sm font-medium text-gray-900 hover:text-primary"
            >
              #{pr.number} {pr.title}
            </a>
            {isLate && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                <Clock className="h-3 w-3" />
                Late
              </span>
            )}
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
        </div>

        {hasDetails && (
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
    </li>
  );
}
