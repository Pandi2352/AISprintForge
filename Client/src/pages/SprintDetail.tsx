import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, FileText, Calendar } from 'lucide-react';
import { ROUTES } from '@/constants';
import { sprintService } from '@/services';
import { formatDate } from '@/lib';
import { cn } from '@/utils';
import {
  HealthScoreGauge,
  SprintItemsTable,
  RiskAlertCard,
  MergedPRList,
} from '@/components/sprint';
import type { SprintDetail as SprintDetailType } from '@/types';

const statusBadge: Record<string, string> = {
  active: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  planned: 'bg-gray-100 text-gray-600',
};

export function SprintDetail() {
  const { owner, repo, sprintId } = useParams<{
    owner: string;
    repo: string;
    sprintId: string;
  }>();

  const [detail, setDetail] = useState<SprintDetailType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!owner || !repo || !sprintId) return;

    const load = async () => {
      setIsLoading(true);
      setError('');
      try {
        const res = await sprintService.getDetail(owner, repo, sprintId);
        setDetail(res.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load sprint');
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [owner, repo, sprintId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center">
        <p className="text-red-600">{error}</p>
        <Link to={ROUTES.INTEGRATED_REPOS} className="mt-4 inline-block text-sm text-primary hover:underline">
          Back to Repos
        </Link>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="py-12 text-center">
        <p className="text-gray-500">Sprint not found.</p>
        <Link to={ROUTES.INTEGRATED_REPOS} className="mt-4 inline-block text-sm text-primary hover:underline">
          Back to Repos
        </Link>
      </div>
    );
  }

  return (
    <div className="py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to={ROUTES.INTEGRATED_REPOS}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Repos
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">{detail.name}</h1>
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 text-xs font-semibold',
            statusBadge[detail.status] ?? 'bg-gray-100 text-gray-600',
          )}
        >
          {detail.status}
        </span>
        <span className="flex items-center gap-1 text-sm text-gray-500">
          <Calendar className="h-3.5 w-3.5" />
          {formatDate(detail.startDate)} — {formatDate(detail.endDate)}
        </span>
      </div>

      {/* Health + Stats Row */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[auto_1fr]">
        <div className="flex justify-center rounded-xl border border-gray-200 bg-white p-6">
          <HealthScoreGauge score={detail.healthScore} />
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <StatBox label="Total Items" value={detail.totalItems} />
          <StatBox label="Done" value={detail.completedItems} accent="text-green-600" />
          <StatBox label="Carryover" value={detail.carryOverItems} accent="text-amber-600" />
          <StatBox label="Risks" value={detail.risks?.length ?? 0} accent="text-red-600" />
        </div>
      </div>

      {/* Sprint Items Table */}
      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold text-gray-900">Sprint Items</h2>
        <SprintItemsTable items={detail.items ?? []} />
      </section>

      {/* Risk Alerts + Merged PRs */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Risk Alerts</h2>
          {(detail.risks ?? []).length === 0 ? (
            <p className="text-sm text-gray-400">No risk alerts for this sprint.</p>
          ) : (
            <div className="space-y-3">
              {detail.risks.map((risk) => (
                <RiskAlertCard key={risk.id} risk={risk} />
              ))}
            </div>
          )}
        </section>

        <section>
          <MergedPRList prs={detail.mergedPRs ?? []} sprintEndDate={detail.endDate} />
        </section>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          to={`${ROUTES.DOCUMENTS}?sprintId=${detail.id}`}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-primary/40 hover:bg-blue-50"
        >
          <FileText className="h-4 w-4 text-primary" />
          Generate Docs
        </Link>
        <a
          href={`https://github.com/${owner}/${repo}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-primary/40 hover:bg-blue-50"
        >
          <ExternalLink className="h-4 w-4 text-primary" />
          View in GitHub
        </a>
      </div>
    </div>
  );
}

function StatBox({ label, value, accent }: { label: string; value: number; accent?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className={cn('mt-1 text-2xl font-bold', accent ?? 'text-gray-900')}>
        {value}
      </p>
    </div>
  );
}
