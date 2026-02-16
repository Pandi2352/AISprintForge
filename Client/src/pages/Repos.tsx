import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, FolderGit2 } from 'lucide-react';
import { ROUTES } from '@/constants';
import { Loading } from '@/components/common';
import { integrationService, sprintService } from '@/services';
import type { IntegrationConnection, IntegrationRepository } from '@/types/integration';
import type { SprintDetail } from '@/types';

interface RepoEntry {
  connection: IntegrationConnection;
  repo: IntegrationRepository;
  key: string;
}

interface RepoSprintInsight {
  state: 'loading' | 'ready' | 'empty' | 'error';
  sprintId?: string;
  fullName?: string;
  sprintName?: string;
  healthScore?: number;
  riskCount?: number;
  highOrCriticalRiskCount?: number;
  error?: string;
}

function healthBadgeClass(score: number) {
  if (score >= 80) {
    return 'bg-green-100 text-green-700';
  }
  if (score >= 60) {
    return 'bg-yellow-100 text-yellow-700';
  }
  return 'bg-red-100 text-red-700';
}

function riskBadgeClass(highOrCritical: number, total: number) {
  if (highOrCritical > 0) {
    return 'bg-red-100 text-red-700';
  }
  if (total > 0) {
    return 'bg-yellow-100 text-yellow-700';
  }
  return 'bg-green-100 text-green-700';
}

export function Repos() {
  const [connections, setConnections] = useState<IntegrationConnection[]>([]);
  const [reposByIntegration, setReposByIntegration] = useState<
    Record<string, IntegrationRepository[]>
  >({});
  const [insightsByRepoKey, setInsightsByRepoKey] = useState<Record<string, RepoSprintInsight>>({});
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setError('');

      try {
        const listResponse = await integrationService.list();
        const coreConnections = listResponse.data.filter((connection) =>
          ['github', 'gitlab'].includes(connection.provider),
        );
        setConnections(coreConnections);

        const responses = await Promise.all(
          coreConnections.map(async (connection) => {
            const reposResponse = await integrationService.listSelectedRepos(connection.id);
            return { integrationId: connection.id, repos: reposResponse.data };
          }),
        );

        const next: Record<string, IntegrationRepository[]> = {};
        for (const response of responses) {
          next[response.integrationId] = response.repos;
        }
        setReposByIntegration(next);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load repositories');
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, []);

  const rows = useMemo<RepoEntry[]>(() => {
    const all = connections.flatMap((connection) =>
      (reposByIntegration[connection.id] ?? []).map((repo) => ({
        connection,
        repo,
        key: `${connection.id}:${repo.fullName}`,
      })),
    );

    if (!search.trim()) {
      return all;
    }

    const query = search.trim().toLowerCase();
    return all.filter(
      ({ repo, connection }) =>
        repo.fullName.toLowerCase().includes(query) ||
        repo.name.toLowerCase().includes(query) ||
        connection.displayName.toLowerCase().includes(query),
    );
  }, [connections, reposByIntegration, search]);

  useEffect(() => {
    const missingRows = rows.filter((row) => !insightsByRepoKey[row.key]);
    if (missingRows.length === 0) {
      return;
    }

    setInsightsByRepoKey((current) => {
      const next = { ...current };
      for (const row of missingRows) {
        next[row.key] = { state: 'loading' };
      }
      return next;
    });

    const loadInsights = async () => {
      const results = await Promise.all(
        missingRows.map(async (row) => {
          const repoFullName = row.repo.fullName;
          if (!repoFullName) {
            return { key: row.key, insight: { state: 'empty' as const } };
          }

          try {
            const listResponse = await sprintService.listByFullName(repoFullName);
            if (listResponse.data.length === 0) {
              return { key: row.key, insight: { state: 'empty' as const } };
            }

            const latest = listResponse.data[0];
            const detailResponse = await sprintService.getDetailByFullName(repoFullName, latest.id);
            const detail = detailResponse.data as SprintDetail | null;
            if (!detail) {
              return { key: row.key, insight: { state: 'empty' as const } };
            }

            const highOrCriticalRiskCount = (detail.risks ?? []).filter(
              (risk) => risk.severity === 'high' || risk.severity === 'critical',
            ).length;

            return {
              key: row.key,
              insight: {
                state: 'ready' as const,
                sprintId: latest.id,
                fullName: repoFullName,
                sprintName: detail.name,
                healthScore: detail.healthScore,
                riskCount: detail.risks?.length ?? 0,
                highOrCriticalRiskCount,
              },
            };
          } catch (insightError) {
            return {
              key: row.key,
              insight: {
                state: 'error' as const,
                error: insightError instanceof Error ? insightError.message : 'Failed to load insight',
              },
            };
          }
        }),
      );

      setInsightsByRepoKey((current) => {
        const next = { ...current };
        for (const result of results) {
          next[result.key] = result.insight;
        }
        return next;
      });
    };

    void loadInsights();
  }, [rows, insightsByRepoKey]);

  return (
    <div className="py-8">
      <h1 className="text-3xl font-bold text-gray-900">Repositories / Projects</h1>
      <p className="mt-2 text-gray-600">
        Selected projects from connected credentials. Use Integrated Repos for project-level actions.
      </p>

      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search selected repositories/projects..."
            className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="mt-6 rounded-xl border border-gray-200 bg-white py-12">
          <Loading />
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center">
          <FolderGit2 className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-semibold text-gray-900">No selected projects</h3>
          <p className="mt-2 text-sm text-gray-500">
            Configure integrations and choose projects in Step 2.
          </p>
          <Link
            to={ROUTES.INTEGRATIONS}
            className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            Open Integrations
          </Link>
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-gray-200 bg-white">
          <div className="grid grid-cols-12 gap-4 border-b border-gray-200 px-4 py-3 text-xs font-semibold uppercase text-gray-500">
            <div className="col-span-4">Repository / Project</div>
            <div className="col-span-2">Provider</div>
            <div className="col-span-3">Connection</div>
            <div className="col-span-3">Sprint Health / Risks</div>
          </div>
          <div className="divide-y divide-gray-100">
            {rows.map(({ connection, repo, key }) => {
              const insight = insightsByRepoKey[key];
              return (
              <div key={`${connection.id}-${repo.fullName}`} className="grid grid-cols-12 gap-4 px-4 py-3">
                <div className="col-span-4">
                  <p className="font-semibold text-gray-900">{repo.fullName}</p>
                  <p className="text-xs text-gray-500">{repo.description || 'No description'}</p>
                </div>
                <div className="col-span-2 flex items-center">
                  <span className="rounded bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700">
                    {connection.provider.toUpperCase()}
                  </span>
                </div>
                <div className="col-span-3 flex items-center">
                  <Link
                    to={`/integrations/setup/${connection.provider}?integrationId=${connection.id}`}
                    className="text-sm font-semibold text-primary hover:text-primary-dark"
                  >
                    {connection.displayName}
                  </Link>
                </div>
                <div className="col-span-3">
                  {!insight || insight.state === 'loading' ? (
                    <p className="text-xs text-gray-500">Loading insight...</p>
                  ) : insight.state === 'empty' ? (
                    <p className="text-xs text-gray-500">No sprint data yet</p>
                  ) : insight.state === 'error' ? (
                    <p className="text-xs text-red-600">{insight.error}</p>
                  ) : (
                    <Link
                      to={`/documents?fullName=${encodeURIComponent(insight.fullName ?? '')}&sprintId=${insight.sprintId}`}
                      className="block space-y-1 text-xs transition-opacity hover:opacity-80"
                    >
                      <p className="font-semibold text-gray-900">{insight.sprintName}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${healthBadgeClass(
                            insight.healthScore ?? 0,
                          )}`}
                        >
                          Health: {insight.healthScore}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${riskBadgeClass(
                            insight.highOrCriticalRiskCount ?? 0,
                            insight.riskCount ?? 0,
                          )}`}
                        >
                          Risks: {insight.riskCount} (H/C: {insight.highOrCriticalRiskCount})
                        </span>
                      </div>
                      <p className="text-[10px] text-primary">View sprint details →</p>
                    </Link>
                  )}
                </div>
              </div>
            )})}
          </div>
        </div>
      )}
    </div>
  );
}
