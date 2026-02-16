import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Search, Plus, X } from 'lucide-react';
import { StepIndicator } from './StepIndicator';
import { Button, Loading } from '@/components/common';
import { integrationService } from '@/services';
import type { IntegrationOrg, IntegrationRepository } from '@/types/integration';

const defaultLabels = ['bug', 'feature', 'priority'];

interface Props {
  provider: string;
  providerName: string;
  integrationId?: string;
  onBack: () => void;
  onNext: () => void;
}

function formatUpdatedAt(updatedAt?: string) {
  if (!updatedAt) {
    return 'Unknown';
  }

  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) {
    return updatedAt;
  }

  return date.toLocaleDateString();
}

export function StepSource({
  providerName,
  integrationId,
  onBack,
  onNext,
}: Props) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [labels, setLabels] = useState(defaultLabels);
  const [organizations, setOrganizations] = useState<IntegrationOrg[]>([]);
  const [repositories, setRepositories] = useState<IntegrationRepository[]>([]);
  const [selectedOrg, setSelectedOrg] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRepoKeys, setSelectedRepoKeys] = useState<string[]>([]);
  const [selectedRepoMap, setSelectedRepoMap] = useState<
    Record<string, IntegrationRepository>
  >({});
  const [isLoadingInitial, setIsLoadingInitial] = useState(false);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadInitialData = async () => {
      if (!integrationId) {
        return;
      }

      setIsLoadingInitial(true);
      setError('');

      try {
        const [orgsResponse, selectedReposResponse] = await Promise.all([
          integrationService.listOrgs(integrationId),
          integrationService.listSelectedRepos(integrationId),
        ]);

        const orgs = orgsResponse.data;
        setOrganizations(orgs);

        const initialOrg = orgs.find((org) => org.login === 'personal')?.login ?? orgs[0]?.login ?? '';
        setSelectedOrg(initialOrg);

        const selectedRepos = selectedReposResponse.data;
        const selectedKeys = selectedRepos.map((repo) => repo.fullName);
        setSelectedRepoKeys(selectedKeys);

        const map: Record<string, IntegrationRepository> = {};
        for (const repo of selectedRepos) {
          map[repo.fullName] = repo;
        }
        setSelectedRepoMap(map);
      } catch (loadError) {
        const message =
          loadError instanceof Error ? loadError.message : 'Failed to load source data';
        setError(message);
      } finally {
        setIsLoadingInitial(false);
      }
    };

    void loadInitialData();
  }, [integrationId]);

  useEffect(() => {
    setPage(1);
  }, [selectedOrg, debouncedSearch, integrationId]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const loadRepos = async () => {
      if (!integrationId || !selectedOrg) {
        return;
      }

      setIsLoadingRepos(true);
      setError('');

      try {
        const reposResponse = await integrationService.listRepos(integrationId, {
          org: selectedOrg,
          search: debouncedSearch || undefined,
          page,
          limit: 25,
        });

        const { items, total: totalItems, limit } = reposResponse.data;
        setRepositories(items);
        setTotal(totalItems);
        setTotalPages(Math.max(Math.ceil(totalItems / limit), 1));

        const selectedFromServer = items
          .filter((repo) => repo.isSelected)
          .map((repo) => repo.fullName);

        if (selectedFromServer.length > 0) {
          setSelectedRepoKeys((prev) => Array.from(new Set([...prev, ...selectedFromServer])));
          setSelectedRepoMap((prev) => {
            const next = { ...prev };
            for (const repo of items) {
              if (repo.isSelected) {
                next[repo.fullName] = {
                  ...repo,
                  selectedLabels: repo.selectedLabels ?? labels,
                };
              }
            }
            return next;
          });
        }
      } catch (loadError) {
        const message =
          loadError instanceof Error ? loadError.message : 'Failed to load repositories';
        setError(message);
      } finally {
        setIsLoadingRepos(false);
      }
    };

    void loadRepos();
  }, [integrationId, selectedOrg, debouncedSearch, labels, page]);

  const selectedCount = selectedRepoKeys.length;

  const toggleRepo = (repo: IntegrationRepository) => {
    setSelectedRepoKeys((prev) => {
      if (prev.includes(repo.fullName)) {
        return prev.filter((key) => key !== repo.fullName);
      }
      return [...prev, repo.fullName];
    });

    setSelectedRepoMap((prev) => {
      if (prev[repo.fullName]) {
        const next = { ...prev };
        delete next[repo.fullName];
        return next;
      }

      return {
        ...prev,
        [repo.fullName]: {
          ...repo,
          selectedLabels: repo.selectedLabels ?? labels,
        },
      };
    });
  };

  const selectAllVisible = () => {
    setSelectedRepoKeys((prev) =>
      Array.from(new Set([...prev, ...repositories.map((repo) => repo.fullName)])),
    );

    setSelectedRepoMap((prev) => {
      const next = { ...prev };
      for (const repo of repositories) {
        next[repo.fullName] = {
          ...repo,
          selectedLabels: repo.selectedLabels ?? labels,
        };
      }
      return next;
    });
  };

  const deselectAllVisible = () => {
    const visibleKeys = new Set(repositories.map((repo) => repo.fullName));

    setSelectedRepoKeys((prev) => prev.filter((key) => !visibleKeys.has(key)));

    setSelectedRepoMap((prev) => {
      const next = { ...prev };
      for (const key of visibleKeys) {
        delete next[key];
      }
      return next;
    });
  };

  const handleContinue = async () => {
    if (!integrationId) {
      setError('Complete authentication first.');
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      const repos = selectedRepoKeys
        .map((key) => selectedRepoMap[key])
        .filter(Boolean)
        .map((repo) => ({
          externalId: repo.externalId,
          name: repo.name,
          fullName: repo.fullName,
          visibility: repo.visibility,
          description: repo.description ?? '',
          stars: repo.stars ?? 0,
          selectedLabels: repo.selectedLabels ?? labels,
        }));

      await integrationService.saveRepos(integrationId, { repos });
      onNext();
    } catch (saveError) {
      const message =
        saveError instanceof Error ? saveError.message : 'Failed to save selected repositories';
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const orgButtons = useMemo(
    () =>
      organizations.map((org) => (
        <button
          key={org.id}
          onClick={() => setSelectedOrg(org.login)}
          className={`flex w-full items-center border-l-4 px-4 py-3 text-left ${
            selectedOrg === org.login
              ? 'border-primary bg-blue-50'
              : 'border-transparent hover:bg-gray-50'
          }`}
        >
          <div className="mr-3 flex h-5 w-5 items-center justify-center rounded bg-primary text-[8px] text-white">
            {org.name[0]}
          </div>
          <span className="font-medium text-gray-900">{org.name}</span>
        </button>
      )),
    [organizations, selectedOrg],
  );

  return (
    <div className="mx-auto max-w-6xl">
      <StepIndicator current={2} />

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-semibold text-gray-900">Step 2: Source Selection</span>
          <span className="text-sm text-gray-500">Step 2 of 4</span>
        </div>
        <div className="mt-2 h-1.5 w-full rounded-full bg-gray-200">
          <div className="h-1.5 rounded-full bg-primary" style={{ width: '50%' }} />
        </div>
      </div>

      <h1 className="mb-2 text-3xl font-bold text-gray-900">Select Projects / Repositories</h1>
      <p className="mb-8 text-gray-600">
        Choose sources to sync for <span className="text-primary">{providerName}</span>.
      </p>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!integrationId && (
        <div className="mb-8 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700">
          Complete Step 1 authentication before selecting projects.
        </div>
      )}

      {integrationId && isLoadingInitial ? (
        <div className="rounded-xl border border-gray-200 bg-white py-16">
          <Loading size="lg" />
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-4">
            <div className="rounded-xl border border-gray-200 bg-white">
              <div className="border-b border-gray-200 p-4">
                <h3 className="font-semibold text-gray-900">Organizations / Groups</h3>
              </div>
              {orgButtons}

              <div className="border-t border-gray-200 p-4">
                <h4 className="mb-2 font-semibold text-gray-900">Sync Settings</h4>
                <div className="mb-2 text-xs font-semibold text-gray-500">DEFAULT LABELS TO WATCH</div>
                <div className="flex flex-wrap gap-2">
                  {labels.map((label) => (
                    <span
                      key={label}
                      className="inline-flex items-center rounded bg-red-100 px-2 py-1 text-xs font-semibold text-red-700"
                    >
                      {label}
                      <X
                        className="ml-1 h-3 w-3 cursor-pointer"
                        onClick={() => setLabels(labels.filter((item) => item !== label))}
                      />
                    </span>
                  ))}
                </div>
                <button className="mt-2 flex items-center text-sm text-gray-600 hover:text-gray-900">
                  <Plus className="mr-1 h-4 w-4 text-primary" />
                  Add label...
                </button>
              </div>
            </div>
          </div>

          <div className="col-span-8">
            <div className="rounded-xl border border-gray-200 bg-white p-6">
              <div className="mb-6 flex items-center justify-between">
                <div className="relative mr-4 flex-1">
                  <Search className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search repositories/projects..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((current) => Math.max(current - 1, 1))}
                    disabled={page <= 1 || isLoadingRepos}
                    className="rounded border border-gray-300 px-2 py-1 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Prev
                  </button>
                  <button
                    onClick={() => setPage((current) => Math.min(current + 1, totalPages))}
                    disabled={page >= totalPages || isLoadingRepos}
                    className="rounded border border-gray-300 px-2 py-1 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Next
                  </button>
                  <button
                    onClick={selectAllVisible}
                    className="text-sm font-semibold text-primary hover:text-primary-dark"
                  >
                    Select All
                  </button>
                  <button
                    onClick={deselectAllVisible}
                    className="text-sm font-semibold text-gray-600 hover:text-gray-800"
                  >
                    Deselect All
                  </button>
                </div>
              </div>

              <div className="mb-3 text-xs text-gray-500">
                Page {page} of {totalPages} | Total projects: {total}
              </div>

              {isLoadingRepos ? (
                <div className="py-10">
                  <Loading />
                </div>
              ) : repositories.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">
                  No repositories/projects found for this organization.
                </p>
              ) : (
                <div className="space-y-3">
                  {repositories.map((repo) => (
                    <div
                      key={repo.externalId}
                      onClick={() => toggleRepo(repo)}
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-gray-200 p-4 transition-colors hover:border-primary/40 hover:bg-blue-50"
                    >
                      <div className="flex flex-1 items-center">
                        <input
                          type="checkbox"
                          checked={selectedRepoKeys.includes(repo.fullName)}
                          onChange={(event) => {
                            event.stopPropagation();
                            toggleRepo(repo);
                          }}
                          className="mr-4 h-5 w-5 rounded border-gray-300 text-primary focus:ring-primary/50"
                        />
                        <div className="flex-1">
                          <div className="mb-1 flex items-center gap-2">
                            <h4 className="font-semibold text-gray-900">{repo.name}</h4>
                            <span
                              className={`rounded px-2 py-0.5 text-xs font-semibold ${
                                repo.visibility === 'public'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-orange-100 text-orange-700'
                              }`}
                            >
                              {repo.visibility.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-600">{repo.description}</p>
                          <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                            <span>Updated {formatUpdatedAt(repo.updatedAt)}</span>
                            <span>* {repo.stars ?? 0}</span>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-gray-400" />
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-6 text-sm text-gray-600">{selectedCount} selected</div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between">
        <button onClick={onBack} className="flex items-center font-semibold text-gray-700 hover:text-gray-900">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Auth
        </button>
        <Button
          variant="primary"
          onClick={handleContinue}
          disabled={!integrationId}
          isLoading={isSaving}
        >
          Continue
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
