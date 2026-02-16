import { useEffect, useState, type MouseEvent } from 'react';
import {
  Check,
  Link as LinkIcon,
  ChevronRight,
  HelpCircle,
  Github,
  Trash2,
} from 'lucide-react';
import { StepIndicator } from './StepIndicator';
import { Button, Loading, Tooltip } from '@/components/common';
import { IntegrationIcon } from '../IntegrationIcon';
import { integrationService } from '@/services';
import { useUI } from '@/hooks';
import type { IntegrationConnection } from '@/types/integration';

interface Props {
  provider: string;
  providerName: string;
  integrationId?: string;
  onIntegrationReady: (integrationId: string | undefined) => void;
  onNext: () => void;
}

export function StepAuth({
  provider,
  providerName,
  integrationId,
  onIntegrationReady,
  onNext,
}: Props) {
  const { confirm, toast } = useUI();
  const [token, setToken] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');

  const [isLoadingConnections, setIsLoadingConnections] = useState(false);
  const [isLoadingExisting, setIsLoadingExisting] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [deletingConnectionId, setDeletingConnectionId] = useState<string>();

  const [existingConnections, setExistingConnections] = useState<IntegrationConnection[]>([]);
  const [isCreateMode, setIsCreateMode] = useState(false);
  const [lastSelectedIntegrationId, setLastSelectedIntegrationId] = useState<string | undefined>(
    integrationId,
  );
  const [error, setError] = useState('');

  const isGitHub = provider === 'github';
  const isGitLab = provider === 'gitlab';
  const isSupportedProvider = isGitHub || isGitLab;

  useEffect(() => {
    const loadConnections = async () => {
      if (!isSupportedProvider) {
        setExistingConnections([]);
        return;
      }

      setIsLoadingConnections(true);
      setError('');

      try {
        const response = await integrationService.list();
        const providerConnections = response.data
          .filter((connection) => connection.provider === provider)
          .sort(
            (a, b) =>
              new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
          );

        setExistingConnections(providerConnections);

        const hasSelected =
          !!integrationId &&
          providerConnections.some((connection) => connection.id === integrationId);

        if (!hasSelected && providerConnections.length > 0 && !isCreateMode) {
          onIntegrationReady(providerConnections[0].id);
        }

        if (!integrationId && providerConnections.length === 0) {
          setIsCreateMode(true);
        }
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : `Failed to load ${providerName} credentials`,
        );
      } finally {
        setIsLoadingConnections(false);
      }
    };

    void loadConnections();
  }, [integrationId, isCreateMode, isSupportedProvider, onIntegrationReady, provider, providerName]);

  useEffect(() => {
    const loadExisting = async () => {
      if (!integrationId || !isSupportedProvider) {
        if (isCreateMode) {
          setDisplayName('');
          setBaseUrl('');
          setToken('');
        }
        return;
      }

      setIsLoadingExisting(true);
      setError('');

      try {
        const response = await integrationService.getById(integrationId);
        const integration = response.data;

        setDisplayName(integration.displayName || '');
        setToken('');

        if (isGitLab) {
          const metadata = integration.metadata || {};
          setBaseUrl(typeof metadata.baseUrl === 'string' ? metadata.baseUrl : '');
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load integration');
      } finally {
        setIsLoadingExisting(false);
      }
    };

    void loadExisting();
  }, [integrationId, isSupportedProvider, isCreateMode, isGitLab]);

  const canContinue = isSupportedProvider && Boolean(integrationId);

  const buildPayload = () => {
    if (isGitHub) {
      return {
        provider: 'github' as const,
        accessToken: token.trim() || undefined,
        displayName: displayName.trim() || undefined,
      };
    }

    if (isGitLab) {
      return {
        provider: 'gitlab' as const,
        accessToken: token.trim() || undefined,
        displayName: displayName.trim() || undefined,
        metadata: {
          baseUrl: baseUrl.trim() || 'https://gitlab.com',
        },
      };
    }

    return null;
  };

  const validateForConnect = () => {
    if (!isSupportedProvider) {
      return `${providerName} setup is not yet available.`;
    }

    const isExisting = Boolean(integrationId && !isCreateMode);

    if (!isExisting && !token.trim()) {
      return `${providerName} token is required.`;
    }

    if (isGitLab && !isExisting && !token.trim()) {
      return 'GitLab personal access token is required.';
    }

    return '';
  };

  const handleConnect = async () => {
    if (isConnecting) {
      return;
    }

    const validationError = validateForConnect();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsConnecting(true);
    setError('');

    try {
      const payload = buildPayload();
      if (!payload) {
        setError(`${providerName} setup is not yet available.`);
        return;
      }

      const isExisting = Boolean(integrationId && !isCreateMode);
      const response =
        isExisting && integrationId
          ? await integrationService.update(integrationId, payload)
          : await integrationService.create(payload);

      onIntegrationReady(response.data.id);
      setIsCreateMode(false);
      toast({
        title: isExisting ? `${providerName} credential updated` : `${providerName} credential saved`,
        variant: 'success',
      });
      onNext();
    } catch (connectError) {
      const message =
        connectError instanceof Error
          ? connectError.message
          : `Failed to connect ${providerName} integration`;
      setError(message);
      toast({ title: 'Credential save failed', message, variant: 'error' });
    } finally {
      setIsConnecting(false);
    }
  };

  const selectExisting = (selectedId: string) => {
    setError('');
    setIsCreateMode(false);
    setLastSelectedIntegrationId(selectedId);
    onIntegrationReady(selectedId);
  };

  const enableCreateMode = () => {
    setError('');
    if (integrationId) {
      setLastSelectedIntegrationId(integrationId);
    }
    setIsCreateMode(true);
    onIntegrationReady(undefined);
    setDisplayName('');
    setBaseUrl('');
    setToken('');
  };

  const handleDeleteCredential = async (
    event: MouseEvent<HTMLButtonElement>,
    connection: IntegrationConnection,
  ) => {
    event.stopPropagation();
    if (deletingConnectionId) {
      return;
    }

    const confirmed = await confirm({
      title: 'Delete Credential',
      message: `Delete "${connection.displayName}"? This also removes its selected projects.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      tone: 'danger',
    });
    if (!confirmed) {
      return;
    }

    setDeletingConnectionId(connection.id);
    setError('');

    try {
      await integrationService.remove(connection.id);

      const nextConnections = existingConnections.filter((item) => item.id !== connection.id);
      setExistingConnections(nextConnections);

      if (nextConnections.length === 0) {
        setIsCreateMode(true);
        onIntegrationReady(undefined);
        setDisplayName('');
        setBaseUrl('');
        setToken('');
      } else if (integrationId === connection.id) {
        const fallbackId = nextConnections[0].id;
        setIsCreateMode(false);
        setLastSelectedIntegrationId(fallbackId);
        onIntegrationReady(fallbackId);
      }
      toast({
        title: `${providerName} credential deleted`,
        variant: 'success',
      });
    } catch (deleteError) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : `Failed to delete ${providerName} credential`;
      setError(message);
      toast({ title: 'Credential delete failed', message, variant: 'error' });
    } finally {
      setDeletingConnectionId(undefined);
    }
  };

  const showCredentialForm =
    isSupportedProvider && (isCreateMode || existingConnections.length === 0 || !!integrationId);

  return (
    <div className="mx-auto max-w-5xl">
      <StepIndicator current={1} />

      <div className="mb-12 text-center">
        <h1 className="mb-4 text-4xl font-bold text-gray-900">Connect {providerName}</h1>
        <p className="text-lg text-gray-600">
          Authenticate and save provider credentials for source discovery and sync.
        </p>
      </div>

      <div className="mx-auto mb-8 max-w-lg">
        <div className="rounded-xl border-2 border-primary bg-white p-8 shadow-lg">
          <div className="mb-4 flex items-start justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
              {provider === 'github' ? (
                <Github className="h-6 w-6" />
              ) : (
                <IntegrationIcon name={providerName} />
              )}
            </div>
            <span className="rounded bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
              SELECTED
            </span>
          </div>

          <h3 className="mb-2 text-xl font-bold text-gray-900">Connect {providerName}</h3>
          <p className="mb-4 text-gray-600">
            We validate credentials and store encrypted tokens for integration setup.
          </p>

          {!isSupportedProvider ? (
            <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-gray-600">
              {providerName} backend integration is not implemented yet. Supported providers: GitHub,
              GitLab.
            </div>
          ) : isLoadingConnections ? (
            <div className="py-8">
              <Loading />
            </div>
          ) : isLoadingExisting ? (
            <div className="py-8">
              <Loading />
            </div>
          ) : (
            <>
              {existingConnections.length > 0 && (
                <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
                  <p className="mb-2 text-xs font-semibold uppercase text-gray-500">
                    Saved Credentials
                  </p>
                  <div className="space-y-2">
                    {existingConnections.map((connection) => (
                      <div
                        key={connection.id}
                        className={`rounded-lg border px-3 py-2 ${
                          integrationId === connection.id
                            ? 'border-primary bg-blue-50'
                            : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            onClick={() => selectExisting(connection.id)}
                            className="flex-1 text-left"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-semibold text-gray-900">
                                {connection.displayName}
                              </p>
                              <span className="text-xs text-gray-500">{connection.status}</span>
                            </div>
                            <p className="text-xs text-gray-500">
                              Selected projects: {connection.selectedRepoCount}
                            </p>
                          </button>
                          <Tooltip content="Delete credential">
                            <button
                              onClick={(event) => handleDeleteCredential(event, connection)}
                              disabled={deletingConnectionId === connection.id}
                              className="rounded border border-red-200 p-1 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </Tooltip>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      onClick={enableCreateMode}
                      className="w-full rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-white"
                    >
                      + Add New Credential
                    </button>
                    {isCreateMode && (
                      <button
                        onClick={() =>
                          selectExisting(lastSelectedIntegrationId ?? existingConnections[0].id)
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-white"
                      >
                        Cancel New Credential
                      </button>
                    )}
                  </div>
                </div>
              )}

              {showCredentialForm && (
                <>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Connection Name (optional)
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    placeholder={`${providerName} - Team Workspace`}
                    className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />

                  {isGitLab && (
                    <>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        GitLab Base URL (optional)
                      </label>
                      <input
                        type="text"
                        value={baseUrl}
                        onChange={(event) => setBaseUrl(event.target.value)}
                        placeholder="https://gitlab.com"
                        className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </>
                  )}

                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Personal Access Token
                  </label>
                  <input
                    type="password"
                    value={token}
                    onChange={(event) => setToken(event.target.value)}
                    placeholder="token"
                    className="mb-4 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />

                  <button
                    onClick={handleConnect}
                    disabled={isConnecting}
                    className="flex w-full items-center justify-center rounded-lg bg-gray-900 px-4 py-3 font-semibold text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <LinkIcon className="mr-2 h-4 w-4" />
                    {isConnecting
                      ? 'Saving...'
                      : integrationId && !isCreateMode
                        ? `Update ${providerName} Credentials`
                        : `Save New ${providerName} Credential`}
                  </button>
                </>
              )}
            </>
          )}

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-start">
          <div className="mr-4 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50">
            <div className="flex h-6 w-6 items-center justify-center rounded border-2 border-primary">
              <Check className="h-4 w-4 text-primary" />
            </div>
          </div>
          <div className="flex-1">
            <h4 className="mb-2 font-semibold text-gray-900">Data & Permissions</h4>
            <p className="mb-4 text-gray-600">
              We use encrypted token storage and scope-limited read access for integration sync.
            </p>
            <div className="grid grid-cols-2 gap-4">
              {[
                'Read project structure',
                'Read pull request / issue metadata',
                'Read status and labels',
                'Run controlled sync jobs',
              ].map((permission) => (
                <div key={permission} className="flex items-center text-sm text-gray-700">
                  <Check className="mr-2 h-4 w-4 text-green-500" />
                  {permission}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between">
        <button className="flex items-center text-gray-500 hover:text-gray-700">
          <HelpCircle className="mr-2 h-5 w-5" />
          Need help?
        </button>
        <div className="flex gap-3">
          <Button variant="ghost">Skip for now</Button>
          <Button variant="primary" onClick={onNext} disabled={!canContinue}>
            Continue
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
