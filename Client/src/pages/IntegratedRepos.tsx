import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, FolderGit2, RefreshCw, ChevronRight, Trash2, Eye, BarChart3 } from 'lucide-react';
import { APP_CONSTANTS, ROUTES } from '@/constants';
import { Loading, Modal, Tooltip } from '@/components/common';
import { integrationService } from '@/services';
import { useUI } from '@/hooks';
import type { IntegrationConnection, IntegrationRepository } from '@/types/integration';

interface ProjectRow {
  integration: IntegrationConnection;
  repo: IntegrationRepository;
  key: string;
}

const supportedProviders = new Set(['github', 'gitlab']);

function formatDateTime(value: string | null) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

export function IntegratedRepos() {
  const { confirm, toast } = useUI();
  const navigate = useNavigate();
  const [connections, setConnections] = useState<IntegrationConnection[]>([]);
  const [reposByIntegration, setReposByIntegration] = useState<
    Record<string, IntegrationRepository[]>
  >({});
  const [search, setSearch] = useState('');
  const [selectedProjectKey, setSelectedProjectKey] = useState('');
  const [isDeletingProjectKey, setIsDeletingProjectKey] = useState('');
  const [detailsRow, setDetailsRow] = useState<ProjectRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [partialErrors, setPartialErrors] = useState<string[]>([]);

  const load = async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setError('');
    setPartialErrors([]);

    try {
      const integrationsResponse = await integrationService.list();
      const coreConnections = integrationsResponse.data.filter((connection) =>
        supportedProviders.has(connection.provider),
      );

      setConnections(coreConnections);

      if (coreConnections.length === 0) {
        setReposByIntegration({});
        setSelectedProjectKey('');
        return;
      }

      const selectedProjectResults = await Promise.all(
        coreConnections.map(async (connection) => {
          try {
            const reposResponse = await integrationService.listSelectedRepos(connection.id);
            return {
              integrationId: connection.id,
              repos: reposResponse.data,
              warning: '',
            };
          } catch (repoError) {
            return {
              integrationId: connection.id,
              repos: [],
              warning:
                repoError instanceof Error
                  ? `${connection.displayName}: ${repoError.message}`
                  : `${connection.displayName}: failed to load selected projects`,
            };
          }
        }),
      );

      const nextReposByIntegration: Record<string, IntegrationRepository[]> = {};
      const nextWarnings: string[] = [];

      for (const result of selectedProjectResults) {
        nextReposByIntegration[result.integrationId] = result.repos;
        if (result.warning) {
          nextWarnings.push(result.warning);
        }
      }

      setReposByIntegration(nextReposByIntegration);
      setPartialErrors(nextWarnings);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Failed to load integrated projects',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const rows = useMemo<ProjectRow[]>(() => {
    const allRows = connections.flatMap((integration) =>
      (reposByIntegration[integration.id] ?? []).map((repo) => ({
        integration,
        repo,
        key: `${integration.id}::${repo.fullName}`,
      })),
    );

    if (!search.trim()) {
      return allRows;
    }

    const query = search.trim().toLowerCase();
    return allRows.filter(
      ({ repo, integration }) =>
        repo.name.toLowerCase().includes(query) ||
        repo.fullName.toLowerCase().includes(query) ||
        (repo.description || '').toLowerCase().includes(query) ||
        integration.displayName.toLowerCase().includes(query) ||
        integration.provider.toLowerCase().includes(query) ||
        String((integration.metadata?.accountLogin as string) || '')
          .toLowerCase()
          .includes(query),
    );
  }, [connections, reposByIntegration, search]);

  useEffect(() => {
    if (selectedProjectKey && !rows.some((row) => row.key === selectedProjectKey)) {
      setSelectedProjectKey('');
    }
  }, [rows, selectedProjectKey]);

  useEffect(() => {
    if (detailsRow && !rows.some((row) => row.key === detailsRow.key)) {
      setDetailsRow(null);
    }
  }, [rows, detailsRow]);

  const selectedRow = useMemo(
    () => rows.find((row) => row.key === selectedProjectKey),
    [rows, selectedProjectKey],
  );

  const groupedRows = useMemo(() => {
    const groups = new Map<string, { integration: IntegrationConnection; projects: ProjectRow[] }>();

    for (const row of rows) {
      const existing = groups.get(row.integration.id);
      if (existing) {
        existing.projects.push(row);
      } else {
        groups.set(row.integration.id, {
          integration: row.integration,
          projects: [row],
        });
      }
    }

    return Array.from(groups.values()).sort((a, b) =>
      a.integration.displayName.localeCompare(b.integration.displayName),
    );
  }, [rows]);

  const handleUseSelectedProject = () => {
    if (!selectedRow) {
      return;
    }

    const payload = {
      integrationId: selectedRow.integration.id,
      provider: selectedRow.integration.provider,
      connectionDisplayName: selectedRow.integration.displayName,
      project: {
        externalId: selectedRow.repo.externalId,
        name: selectedRow.repo.name,
        fullName: selectedRow.repo.fullName,
        owner: selectedRow.repo.owner ?? '',
      },
      selectedAt: new Date().toISOString(),
    };

    localStorage.setItem(
      APP_CONSTANTS.STORAGE_KEYS.SELECTED_INTEGRATION_PROJECT,
      JSON.stringify(payload),
    );

    const params = new URLSearchParams({
      integrationId: selectedRow.integration.id,
      provider: selectedRow.integration.provider,
      project: selectedRow.repo.name,
      fullName: selectedRow.repo.fullName,
    });

    toast({
      title: 'Project selected',
      message: selectedRow.repo.fullName,
      variant: 'success',
      durationMs: 1800,
    });
    navigate(`${ROUTES.DOCUMENTS}?${params.toString()}`);
  };

  const toSaveRepoPayload = (repos: IntegrationRepository[]) => ({
    repos: repos.map((repo) => ({
      externalId: repo.externalId,
      name: repo.name,
      fullName: repo.fullName,
      visibility: repo.visibility,
      description: repo.description ?? '',
      stars: repo.stars ?? 0,
      selectedLabels: repo.selectedLabels ?? [],
    })),
  });

  const handleDeleteProject = async (row: ProjectRow) => {
    if (isDeletingProjectKey) {
      return;
    }

    const confirmed = await confirm({
      title: 'Remove Selected Project',
      message: `Remove "${row.repo.fullName}" from ${row.integration.displayName}?`,
      confirmLabel: 'Remove',
      cancelLabel: 'Cancel',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    setIsDeletingProjectKey(row.key);
    setError('');

    try {
      const current = reposByIntegration[row.integration.id] ?? [];
      const remaining = current.filter((repo) => repo.fullName !== row.repo.fullName);

      await integrationService.saveRepos(row.integration.id, toSaveRepoPayload(remaining));

      setReposByIntegration((prev) => ({
        ...prev,
        [row.integration.id]: remaining,
      }));

      setConnections((prev) =>
        prev.map((connection) =>
          connection.id === row.integration.id
            ? {
                ...connection,
                selectedRepoCount: remaining.length,
                updatedAt: new Date().toISOString(),
              }
            : connection,
        ),
      );

      if (selectedProjectKey === row.key) {
        setSelectedProjectKey('');
      }

      toast({
        title: 'Project removed',
        message: `${row.repo.fullName} removed from selected projects`,
        variant: 'success',
      });
    } catch (deleteError) {
      const message =
        deleteError instanceof Error ? deleteError.message : 'Failed to remove selected project';
      setError(message);
      toast({ title: 'Project removal failed', message, variant: 'error' });
    } finally {
      setIsDeletingProjectKey('');
    }
  };

  return (
    <div className="py-8">
      <div className="mb-6 flex items-center text-sm text-gray-500">
        <Link to={ROUTES.INTEGRATIONS} className="hover:text-gray-700">
          Integrations
        </Link>
        <span className="mx-2">&rsaquo;</span>
        <span className="font-medium text-gray-900">Integrated Repos</span>
      </div>

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Integrated Projects</h1>
            <p className="mt-2 text-gray-600">
              Selected projects from Step 2, with full integration connection details.
            </p>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Total Selected Projects</div>
            <div className="text-2xl font-bold text-primary">{rows.length}</div>
          </div>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by project/provider/account..."
              className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <button
            onClick={() => void load(true)}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`mr-1 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-primary/20 bg-blue-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-700">
            {selectedRow
              ? `Selected: ${selectedRow.repo.fullName} (${selectedRow.integration.displayName})`
              : 'Select one project to continue to next steps.'}
          </p>
          <Tooltip content="Store this project and continue to next page">
            <button
              onClick={handleUseSelectedProject}
              disabled={!selectedRow}
              className="inline-flex items-center rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Use Selected Project
              <ChevronRight className="ml-1 h-4 w-4" />
            </button>
          </Tooltip>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {partialErrors.length > 0 && (
        <div className="mb-6 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
          Some integration project lists could not be loaded:
          <ul className="mt-1 list-disc pl-5">
            {partialErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-xl border border-gray-200 bg-white py-14">
          <Loading />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center">
          <FolderGit2 className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-semibold text-gray-900">No selected projects yet</h3>
          <p className="mt-2 text-sm text-gray-500">
            Complete Step 2 in integration setup and choose projects to list them here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedRows.map(({ integration, projects }) => {
            const accountLogin = String((integration.metadata?.accountLogin as string) || 'N/A');
            const accountId = String((integration.metadata?.accountId as string | number) || 'N/A');
            const avatarUrl = String((integration.metadata?.avatarUrl as string) || '');
            const githubPermissions =
              integration.metadata?.githubPermissions &&
              typeof integration.metadata.githubPermissions === 'object'
                ? integration.metadata.githubPermissions
                : undefined;

            const permissionHints = Array.isArray(integration.metadata?.permissionHints)
              ? (integration.metadata.permissionHints as string[]).filter(Boolean)
              : [];

            const permissionDisplay = Array.isArray(githubPermissions?.display)
              ? githubPermissions.display.filter(Boolean)
              : integration.scopes.length > 0
                ? integration.scopes
                : permissionHints.length > 0
                  ? permissionHints
                  : integration.provider === 'github'
                    ? ['fine-grained-token-permissions-not-exposed']
                    : [];

            const scopeSource =
              (typeof githubPermissions?.source === 'string' ? githubPermissions.source : undefined) ||
              (typeof integration.metadata?.scopeSource === 'string'
                ? integration.metadata.scopeSource
                : undefined) ||
              'unavailable';

            return (
              <div key={integration.id} className="rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-200 px-4 py-3">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt="account avatar"
                          className="h-9 w-9 rounded-full border border-gray-200"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-full border border-gray-200 bg-gray-100" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{integration.displayName}</p>
                        <p className="text-xs text-gray-500">
                          {integration.provider.toUpperCase()} | Status: {integration.status}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-gray-500">Projects: {projects.length}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-xs text-gray-600 md:grid-cols-3">
                    <p>
                      <span className="font-semibold">Integration ID:</span> {integration.id}
                    </p>
                    <p>
                      <span className="font-semibold">Account Login:</span> {accountLogin}
                    </p>
                    <p>
                      <span className="font-semibold">Account ID:</span> {accountId}
                    </p>
                    <p>
                      <span className="font-semibold">Connected At:</span>{' '}
                      {formatDateTime(integration.connectedAt)}
                    </p>
                    <p>
                      <span className="font-semibold">Last Sync:</span>{' '}
                      {formatDateTime(integration.lastSyncAt)}
                    </p>
                    <p>
                      <span className="font-semibold">Selected Repo Count:</span>{' '}
                      {integration.selectedRepoCount}
                    </p>
                    <p>
                      <span className="font-semibold">Created At:</span>{' '}
                      {formatDateTime(integration.createdAt)}
                    </p>
                    <p>
                      <span className="font-semibold">Updated At:</span>{' '}
                      {formatDateTime(integration.updatedAt)}
                    </p>
                    <p>
                      <span className="font-semibold">Scopes / Permissions:</span>{' '}
                      {permissionDisplay.length > 0 ? permissionDisplay.join(', ') : '[]'}
                    </p>
                    <p>
                      <span className="font-semibold">Permission Source:</span> {scopeSource}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-gray-100">
                  {projects.map(({ key, repo }) => (
                    <div
                      key={key}
                      onClick={() => setSelectedProjectKey(key)}
                      className={`grid cursor-pointer grid-cols-12 gap-4 px-4 py-4 text-left hover:bg-gray-50 ${
                        selectedProjectKey === key ? 'bg-blue-50' : ''
                      }`}
                    >
                      <div className="col-span-1 flex items-center">
                        <input
                          type="radio"
                          checked={selectedProjectKey === key}
                          onChange={() => setSelectedProjectKey(key)}
                          className="h-4 w-4 border-gray-300 text-primary focus:ring-primary/50"
                        />
                      </div>
                      <div className="col-span-5">
                        <p className="font-semibold text-gray-900">{repo.name}</p>
                        <p className="text-xs text-gray-600">{repo.fullName}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {repo.description || 'No description'}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs font-semibold uppercase text-gray-500">Visibility</p>
                        <p className="text-sm text-gray-800">{repo.visibility.toUpperCase()}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs font-semibold uppercase text-gray-500">Stars</p>
                        <p className="text-sm text-gray-800">{repo.stars ?? 0}</p>
                      </div>
                      <div className="col-span-2 flex items-center justify-end gap-2">
                        {repo.fullName.includes('/') && (
                          <Tooltip content="View sprint health and details">
                            <Link
                              to={ROUTES.REPOS}
                              onClick={(event) => event.stopPropagation()}
                              className="inline-flex items-center rounded border border-gray-200 px-2 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                            >
                              <BarChart3 className="mr-1 h-3.5 w-3.5" />
                              Sprints
                            </Link>
                          </Tooltip>
                        )}
                        <Tooltip content="View project details">
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              setDetailsRow({ integration, repo, key });
                            }}
                            className="inline-flex items-center rounded border border-gray-200 px-2 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            <Eye className="mr-1 h-3.5 w-3.5" />
                            Details
                          </button>
                        </Tooltip>
                        <Tooltip content="Remove from selected project list">
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              void handleDeleteProject({
                                integration,
                                repo,
                                key,
                              });
                            }}
                            disabled={isDeletingProjectKey === key}
                            className="inline-flex items-center rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <Trash2 className="mr-1 h-3.5 w-3.5" />
                            {isDeletingProjectKey === key ? 'Removing...' : 'Delete'}
                          </button>
                        </Tooltip>
                        <ChevronRight className="h-4 w-4 text-gray-400" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={!!detailsRow}
        onClose={() => setDetailsRow(null)}
        title={detailsRow ? `Project Details: ${detailsRow.repo.name}` : 'Project Details'}
        description={
          detailsRow
            ? `${detailsRow.integration.displayName} (${detailsRow.integration.provider.toUpperCase()})`
            : ''
        }
        maxWidthClassName="max-w-3xl"
        footer={
          <div className="flex items-center justify-between">
            <button
              onClick={() => detailsRow && void handleDeleteProject(detailsRow)}
              disabled={!detailsRow || isDeletingProjectKey === detailsRow.key}
              className="inline-flex items-center rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Trash2 className="mr-1 h-4 w-4" />
              {detailsRow && isDeletingProjectKey === detailsRow.key ? 'Removing...' : 'Delete Project'}
            </button>
            <button
              onClick={() => setDetailsRow(null)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Close
            </button>
          </div>
        }
      >
        {detailsRow && (
          <div className="grid grid-cols-1 gap-3 text-sm text-gray-700 md:grid-cols-2">
            <p>
              <span className="font-semibold">Project Name:</span> {detailsRow.repo.name}
            </p>
            <p>
              <span className="font-semibold">Full Name:</span> {detailsRow.repo.fullName}
            </p>
            <p>
              <span className="font-semibold">External ID:</span> {detailsRow.repo.externalId}
            </p>
            <p>
              <span className="font-semibold">Owner:</span> {detailsRow.repo.owner || 'N/A'}
            </p>
            <p>
              <span className="font-semibold">Visibility:</span>{' '}
              {detailsRow.repo.visibility.toUpperCase()}
            </p>
            <p>
              <span className="font-semibold">Stars:</span> {detailsRow.repo.stars ?? 0}
            </p>
            <div className="md:col-span-2">
              <p className="font-semibold">Description:</p>
              <p className="mt-1 text-gray-600">{detailsRow.repo.description || 'No description'}</p>
            </div>
            <div className="md:col-span-2">
              <p className="font-semibold">Selected Labels:</p>
              <p className="mt-1 text-gray-600">
                {detailsRow.repo.selectedLabels?.length
                  ? detailsRow.repo.selectedLabels.join(', ')
                  : 'None'}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
