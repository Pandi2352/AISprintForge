import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { ROUTES } from '@/constants';
import { IntegrationCard } from '@/components/integrations/IntegrationCard';
import {
  integrations,
  type IntegrationStatus,
} from '@/constants/integrations';
import { integrationService } from '@/services';
import { Loading } from '@/components/common';
import type {
  IntegrationConnection,
  IntegrationConnectionStatus,
  IntegrationRepository,
} from '@/types/integration';

function toCardStatus(statuses: IntegrationConnectionStatus[]): IntegrationStatus {
  if (statuses.includes('connected')) {
    return 'connected';
  }

  if (statuses.includes('re-auth-required') || statuses.includes('error')) {
    return 're-auth-required';
  }

  return 'not-connected';
}

export function Integrations() {
  const [projectQuery, setProjectQuery] = useState('');
  const [projectProviderFilter, setProjectProviderFilter] = useState<'all' | 'github' | 'gitlab'>('all');
  const [connections, setConnections] = useState<IntegrationConnection[]>([]);
  const [projectsByIntegration, setProjectsByIntegration] = useState<
    Record<string, IntegrationRepository[]>
  >({});
  const [isLoadingConnections, setIsLoadingConnections] = useState(true);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const loadConnections = async () => {
      setIsLoadingConnections(true);
      setLoadError('');

      try {
        const response = await integrationService.list();
        setConnections(response.data);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to load integrations';
        setLoadError(message);
      } finally {
        setIsLoadingConnections(false);
      }
    };

    void loadConnections();
  }, []);

  useEffect(() => {
    const loadSelectedProjects = async () => {
      if (connections.length === 0) {
        setProjectsByIntegration({});
        return;
      }

      const eligibleConnections = connections.filter(
        (connection) =>
          connection.status === 'connected' || connection.selectedRepoCount > 0,
      );

      if (eligibleConnections.length === 0) {
        setProjectsByIntegration({});
        return;
      }

      setIsLoadingProjects(true);

      try {
        const responses = await Promise.all(
          eligibleConnections.map(async (connection) => {
            const result = await integrationService.listSelectedRepos(connection.id);
            return { integrationId: connection.id, repos: result.data };
          }),
        );

        const next: Record<string, IntegrationRepository[]> = {};
        for (const response of responses) {
          next[response.integrationId] = response.repos;
        }
        setProjectsByIntegration(next);
      } catch {
        setProjectsByIntegration({});
      } finally {
        setIsLoadingProjects(false);
      }
    };

    void loadSelectedProjects();
  }, [connections]);

  const statusByProvider = useMemo(() => {
    const map = new Map<string, IntegrationConnectionStatus[]>();
    for (const connection of connections) {
      const statuses = map.get(connection.provider) ?? [];
      statuses.push(connection.status);
      map.set(connection.provider, statuses);
    }
    return map;
  }, [connections]);

  const integrationsWithStatus = useMemo(
    () =>
      integrations.map((item) => ({
        ...item,
        status: toCardStatus(statusByProvider.get(item.id) ?? []),
      })),
    [statusByProvider],
  );

  const configuredCoreConnections = useMemo(
    () =>
      connections
        .filter((connection) =>
          ['github', 'gitlab'].includes(connection.provider),
        )
        .sort((a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        ),
    [connections],
  );

  const configuredProjects = useMemo(
    () =>
      configuredCoreConnections.flatMap((connection) =>
        (projectsByIntegration[connection.id] ?? []).map((project) => ({
          connection,
          project,
        })),
      ),
    [configuredCoreConnections, projectsByIntegration],
  );

  const groupedProjects = useMemo(() => {
    return configuredCoreConnections
      .filter((connection) =>
        projectProviderFilter === 'all' ? true : connection.provider === projectProviderFilter,
      )
      .map((connection) => {
        const rawProjects = projectsByIntegration[connection.id] ?? [];
        const projects = rawProjects.filter((project) => {
          if (!projectQuery.trim()) {
            return true;
          }

          const query = projectQuery.trim().toLowerCase();
          return (
            project.name.toLowerCase().includes(query) ||
            project.fullName.toLowerCase().includes(query)
          );
        });

        return {
          connection,
          projects,
        };
      })
      .filter((entry) => entry.projects.length > 0);
  }, [configuredCoreConnections, projectProviderFilter, projectQuery, projectsByIntegration]);

  return (
    <div className="py-8">
      <div className="mb-6 flex items-center text-sm text-gray-500">
        <Link to={ROUTES.SETTINGS} className="hover:text-gray-700">
          Settings
        </Link>
        <span className="mx-2">&rsaquo;</span>
        <span className="font-medium text-gray-900">Integrations</span>
      </div>

      {/* Header */}
      <div className="mb-8 rounded-xl border border-gray-200 bg-white p-8">
        <h1 className="mb-3 text-3xl font-bold text-gray-900">Version Control Integrations</h1>
        <p className="max-w-2xl text-lg text-gray-600">
          Connect your GitHub and GitLab accounts to sync repositories, track pull requests,
          and automate your sprint workflow.
        </p>
      </div>

      {loadError && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {/* Integration Cards */}
      <div className="mb-8 grid gap-6 sm:grid-cols-2">
        {integrationsWithStatus.map((integration) => (
          <IntegrationCard key={integration.id} integration={integration} />
        ))}
      </div>

      {/* Configured Connections */}
      <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">Configured Connections</h3>
          <span className="text-sm font-medium text-gray-500">
            {configuredCoreConnections.length} configured
          </span>
        </div>

        {isLoadingConnections ? (
          <div className="py-6">
            <Loading />
          </div>
        ) : configuredCoreConnections.length === 0 ? (
          <p className="text-sm text-gray-600">
            No GitHub or GitLab integration configured yet. Connect a provider above to get started.
          </p>
        ) : (
          <div className="space-y-3">
            {configuredCoreConnections.map((connection) => (
              <Link
                key={connection.id}
                to={`/integrations/setup/${connection.provider}?integrationId=${connection.id}`}
                className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3 transition-colors hover:border-primary/40 hover:bg-blue-50"
              >
                <div>
                  <p className="font-semibold text-gray-900">{connection.displayName}</p>
                  <p className="text-sm text-gray-600">
                    {connection.provider.toUpperCase()} · {connection.selectedRepoCount} selected project(s)
                  </p>
                </div>
                <span className="text-sm font-semibold text-primary">Configure</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Projects By Integration */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-bold text-gray-900">Projects By Integration</h3>
          <span className="text-sm font-medium text-gray-500">
            {configuredProjects.length} project(s)
          </span>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search projects..."
              value={projectQuery}
              onChange={(event) => setProjectQuery(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          <select
            value={projectProviderFilter}
            onChange={(event) =>
              setProjectProviderFilter(event.target.value as 'all' | 'github' | 'gitlab')
            }
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="all">All Providers</option>
            <option value="github">GitHub</option>
            <option value="gitlab">GitLab</option>
          </select>
        </div>

        {isLoadingConnections || isLoadingProjects ? (
          <div className="py-6">
            <Loading />
          </div>
        ) : configuredProjects.length === 0 ? (
          <p className="text-sm text-gray-600">
            No selected projects yet. Configure a provider and select projects in Step 2.
          </p>
        ) : groupedProjects.length === 0 ? (
          <p className="text-sm text-gray-600">No projects match your filter.</p>
        ) : (
          <div className="space-y-4">
            {groupedProjects.map(({ connection, projects }) => (
              <div key={connection.id} className="rounded-lg border border-gray-200">
                <Link
                  to={`/integrations/setup/${connection.provider}?integrationId=${connection.id}`}
                  className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-3"
                >
                  <div>
                    <p className="font-semibold text-gray-900">{connection.displayName}</p>
                    <p className="text-xs text-gray-600">
                      {connection.provider.toUpperCase()} · {projects.length} project(s)
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-primary">Manage</span>
                </Link>

                <div className="divide-y divide-gray-100">
                  {projects.map((project) => (
                    <Link
                      key={`${connection.id}-${project.externalId}`}
                      to={`/integrations/setup/${connection.provider}?integrationId=${connection.id}`}
                      className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-blue-50"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{project.fullName}</p>
                        <p className="text-xs text-gray-500">{project.description || 'No description'}</p>
                      </div>
                      <span className="rounded bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700">
                        {project.visibility.toUpperCase()}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
