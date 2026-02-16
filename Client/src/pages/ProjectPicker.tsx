import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Github, GitlabIcon, ArrowLeft, Search, Loader2, FolderGit2 } from 'lucide-react';
import { ROUTES } from '@/constants';
import { integrationService } from '@/services';
import { setSelectedIntegrationProject } from '@/lib';
import { useUI } from '@/hooks';
import type { IntegrationConnection, IntegrationRepository } from '@/types/integration';

type Step = 'provider' | 'project';

const PROVIDER_ICONS: Record<string, typeof Github> = {
  github: Github,
  gitlab: GitlabIcon,
};

export function ProjectPicker() {
  const navigate = useNavigate();
  const { toast } = useUI();

  const [step, setStep] = useState<Step>('provider');
  const [integrations, setIntegrations] = useState<IntegrationConnection[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Step 2 state
  const [selectedIntegration, setSelectedIntegration] = useState<IntegrationConnection | null>(null);
  const [repos, setRepos] = useState<IntegrationRepository[]>([]);
  const [isLoadingRepos, setIsLoadingRepos] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await integrationService.list();
        const filtered = (res.data ?? []).filter(
          (i) => i.provider === 'github' || i.provider === 'gitlab',
        );
        setIntegrations(filtered);
      } catch {
        toast({ title: 'Failed to load integrations', variant: 'error' });
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, []);

  const githubIntegrations = integrations.filter((i) => i.provider === 'github');
  const gitlabIntegrations = integrations.filter((i) => i.provider === 'gitlab');

  const selectProvider = async (integration: IntegrationConnection) => {
    setSelectedIntegration(integration);
    setStep('project');
    setIsLoadingRepos(true);
    try {
      const res = await integrationService.listSelectedRepos(integration.id);
      setRepos(res.data ?? []);
    } catch {
      toast({ title: 'Failed to load repos', variant: 'error' });
    } finally {
      setIsLoadingRepos(false);
    }
  };

  const selectProject = (repo: IntegrationRepository) => {
    if (!selectedIntegration) return;

    setSelectedIntegrationProject({
      integrationId: selectedIntegration.id,
      provider: selectedIntegration.provider,
      connectionDisplayName: selectedIntegration.displayName,
      project: {
        externalId: repo.externalId,
        name: repo.name,
        fullName: repo.fullName,
        owner: repo.fullName.split('/')[0] ?? '',
      },
      selectedAt: new Date().toISOString(),
    });

    toast({
      title: 'Project selected',
      message: repo.fullName,
      variant: 'success',
    });

    navigate(ROUTES.DASHBOARD);
  };

  const filteredRepos = repos.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      r.fullName.toLowerCase().includes(q) ||
      r.name.toLowerCase().includes(q) ||
      (r.description ?? '').toLowerCase().includes(q)
    );
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl py-10">
      <div className="flex items-center gap-3">
        <FolderGit2 className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold text-gray-900">Select a Project</h1>
      </div>
      <p className="mt-2 text-sm text-gray-600">
        {step === 'provider'
          ? 'Choose a connected provider to browse your repositories.'
          : 'Select a repository to work with.'}
      </p>

      {step === 'provider' && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {/* GitHub card */}
          <ProviderCard
            provider="github"
            label="GitHub"
            integrations={githubIntegrations}
            onSelect={selectProvider}
          />
          {/* GitLab card */}
          <ProviderCard
            provider="gitlab"
            label="GitLab"
            integrations={gitlabIntegrations}
            onSelect={selectProvider}
          />
        </div>
      )}

      {step === 'project' && selectedIntegration && (
        <div className="mt-6">
          <button
            onClick={() => {
              setStep('provider');
              setSelectedIntegration(null);
              setRepos([]);
              setSearchQuery('');
            }}
            className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to providers
          </button>

          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {(() => {
                  const Icon = PROVIDER_ICONS[selectedIntegration.provider] ?? FolderGit2;
                  return <Icon className="h-5 w-5 text-gray-700" />;
                })()}
                <h2 className="font-semibold text-gray-900">{selectedIntegration.displayName}</h2>
              </div>
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                {selectedIntegration.status}
              </span>
            </div>

            <div className="relative mt-4">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search repositories..."
                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            {isLoadingRepos ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : filteredRepos.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-500">
                {repos.length === 0
                  ? 'No selected repositories. Go to Integrations to select repos first.'
                  : 'No repositories match your search.'}
              </p>
            ) : (
              <ul className="mt-3 max-h-96 space-y-2 overflow-auto">
                {filteredRepos.map((repo) => (
                  <li key={repo.id || repo.fullName}>
                    <button
                      onClick={() => selectProject(repo)}
                      className="flex w-full items-start gap-3 rounded-lg border border-gray-200 p-3 text-left transition hover:border-primary hover:bg-primary/5"
                    >
                      <FolderGit2 className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {repo.fullName}
                        </p>
                        {repo.description && (
                          <p className="mt-0.5 truncate text-xs text-gray-500">
                            {repo.description}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600">
                        {repo.visibility}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ProviderCard({
  provider,
  label,
  integrations,
  onSelect,
}: {
  provider: string;
  label: string;
  integrations: IntegrationConnection[];
  onSelect: (integration: IntegrationConnection) => void;
}) {
  const navigate = useNavigate();
  const Icon = PROVIDER_ICONS[provider] ?? FolderGit2;
  const connected = integrations.filter((i) => i.status === 'connected');

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <Icon className="h-8 w-8 text-gray-800" />
        <div>
          <h3 className="font-semibold text-gray-900">{label}</h3>
          <p className="text-xs text-gray-500">
            {connected.length > 0
              ? `${connected.length} connected account${connected.length > 1 ? 's' : ''}`
              : 'Not connected'}
          </p>
        </div>
      </div>

      {connected.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {connected.map((integration) => (
            <li key={integration.id}>
              <button
                onClick={() => void onSelect(integration)}
                className="flex w-full items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-left text-sm transition hover:border-primary hover:bg-primary/5"
              >
                <span className="font-medium text-gray-800">{integration.displayName}</span>
                <span className="text-xs text-gray-500">
                  {integration.selectedRepoCount ?? 0} repos
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <button
          onClick={() =>
            navigate(ROUTES.INTEGRATION_SETUP.replace(':provider', provider))
          }
          className="mt-4 w-full rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 transition hover:border-primary hover:text-primary"
        >
          Connect {label}
        </button>
      )}
    </div>
  );
}
