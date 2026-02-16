import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FileText,
  RefreshCw,
  Sparkles,
  FolderGit2,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowRightLeft,
  CircleDot,
  GitPullRequest,
  Milestone as MilestoneIcon,
  MessageSquare,
} from 'lucide-react';
import { ROUTES } from '@/constants';
import { Loading } from '@/components/common';
import { IssuesTable, PullRequestsTable, MilestonesList } from '@/components/sprint';
import {
  aiService,
  integrationService,
  publishService,
  sprintService,
  userSettingsService,
  projectService,
} from '@/services';
import { ChatReportPanel } from '@/components/chat';
import {
  setSelectedIntegrationProject,
  getSelectedIntegrationProject,
  type SelectedIntegrationProjectContext,
} from '@/lib';
import { useUI } from '@/hooks';
import type {
  AiDocument,
  DashboardSummary,
  DocumentType,
  GitHubIssue,
  GitHubPullRequest,
  Milestone,
  Sprint,
} from '@/types';

type DashboardTab = 'issues' | 'pull-requests' | 'milestones' | 'ai-docs' | 'ai-chat';

const tabs: Array<{ key: DashboardTab; label: string; icon: typeof CircleDot }> = [
  { key: 'issues', label: 'Issues', icon: CircleDot },
  { key: 'pull-requests', label: 'Merge Requests', icon: GitPullRequest },
  { key: 'milestones', label: 'Milestones', icon: MilestoneIcon },
  { key: 'ai-docs', label: 'AI Documents', icon: FileText },
  { key: 'ai-chat', label: 'AI Chat', icon: MessageSquare },
];

const documentConfigs: Array<{ type: DocumentType; title: string; description: string }> = [
  { type: 'sprint_summary', title: 'Sprint Summary', description: 'Overview of sprint progress, velocity, and key outcomes' },
  { type: 'release_notes', title: 'Release Notes', description: 'User-facing changelog of shipped features and fixes' },
  { type: 'tech_notes', title: 'Technical Notes', description: 'Internal engineering notes on architecture and decisions' },
  { type: 'merge_activity', title: 'Merge Activity', description: 'Detailed merge report with contributors and code changes' },
];

function isValidMongoObjectId(value: string) {
  return /^[a-fA-F0-9]{24}$/.test(value.trim());
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getStatusColor(status: string) {
  switch (status) {
    case 'active':
      return { bg: 'bg-emerald-50', border: 'border-emerald-200', text: 'text-emerald-700', dot: 'bg-emerald-500' };
    case 'completed':
      return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', dot: 'bg-blue-500' };
    default:
      return { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-600', dot: 'bg-gray-400' };
  }
}

export function Documents() {
  const { toast } = useUI();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedProject, setSelectedProject] = useState<SelectedIntegrationProjectContext | null>(null);

  // ── Dashboard state ──
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    (searchParams.get('tab') as DashboardTab) || 'issues',
  );

  // ── Tab data (lazy-loaded) ──
  const [issues, setIssues] = useState<GitHubIssue[] | null>(null);
  const [pullRequests, setPullRequests] = useState<GitHubPullRequest[] | null>(null);
  const [milestones, setMilestones] = useState<Milestone[] | null>(null);
  const [isLoadingTab, setIsLoadingTab] = useState(false);
  const [loadedTabs, setLoadedTabs] = useState<Set<DashboardTab>>(new Set());

  // ── AI Documents state ──
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [selectedSprintId, setSelectedSprintId] = useState('');
  const [documents, setDocuments] = useState<AiDocument[]>([]);
  const [isLoadingSprints, setIsLoadingSprints] = useState(false);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [generatingType, setGeneratingType] = useState<DocumentType | ''>('');
  const [retryingDocId, setRetryingDocId] = useState('');
  const [publishResultUrl, setPublishResultUrl] = useState('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [hasTelegramConfig, setHasTelegramConfig] = useState(false);

  // ── Shared state ──
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState('');

  // ── Project context from URL or localStorage ──
  useEffect(() => {
    const queryIntegrationId = searchParams.get('integrationId') ?? '';
    const queryProvider = searchParams.get('provider') ?? '';
    const queryProjectName = searchParams.get('project') ?? '';
    const queryFullName = searchParams.get('fullName') ?? '';

    if (queryIntegrationId && queryProvider && queryProjectName && queryFullName) {
      const context = setSelectedIntegrationProject({
        integrationId: queryIntegrationId,
        provider: queryProvider,
        project: {
          name: queryProjectName,
          fullName: queryFullName,
        },
        selectedAt: new Date().toISOString(),
      });
      setSelectedProject(context);
      return;
    }

    setSelectedProject(getSelectedIntegrationProject());
  }, [searchParams]);

  const fullName = selectedProject?.project.fullName ?? '';

  // ── Tab URL sync ──
  const switchTab = useCallback(
    (tab: DashboardTab) => {
      setActiveTab(tab);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', tab);
        return next;
      });
    },
    [setSearchParams],
  );

  // ── Load summary ──
  const loadSummary = useCallback(async () => {
    if (!fullName) return;
    setIsLoadingSummary(true);
    try {
      const res = await projectService.getSummary(fullName);
      setSummary(res.data);
    } catch {
      // Summary failure is non-critical
    } finally {
      setIsLoadingSummary(false);
    }
  }, [fullName]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  // ── Lazy-load tab data ──
  const loadTabData = useCallback(
    async (tab: DashboardTab, forceReload = false) => {
      if (!fullName) return;
      if (!forceReload && loadedTabs.has(tab)) return;

      setIsLoadingTab(true);
      try {
        if (tab === 'issues') {
          const res = await projectService.getIssues(fullName);
          setIssues(res.data);
        } else if (tab === 'pull-requests') {
          const res = await projectService.getPullRequests(fullName);
          setPullRequests(res.data);
        } else if (tab === 'milestones') {
          const res = await projectService.getMilestones(fullName);
          setMilestones(res.data);
        }
        setLoadedTabs((prev) => new Set(prev).add(tab));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setIsLoadingTab(false);
      }
    },
    [fullName, loadedTabs],
  );

  useEffect(() => {
    if (activeTab !== 'ai-docs' && activeTab !== 'ai-chat') {
      void loadTabData(activeTab);
    }
  }, [activeTab, loadTabData]);

  // ── Sprint ID from URL ──
  useEffect(() => {
    const querySprintId = searchParams.get('sprintId') ?? '';
    if (querySprintId) {
      setSelectedSprintId(querySprintId);
      return;
    }
    setSelectedSprintId('');
  }, [searchParams]);

  // ── Load sprints ──
  useEffect(() => {
    const loadSprints = async () => {
      if (!fullName) {
        setSprints([]);
        return;
      }

      setIsLoadingSprints(true);
      try {
        const sprintResponse = await sprintService.listByFullName(fullName);
        const nextSprints = sprintResponse.data;
        setSprints(nextSprints);

        if (!selectedSprintId && nextSprints.length > 0) {
          setSelectedSprintId(nextSprints[0].id);
        }
      } catch (loadError) {
        // Sprint loading failure is non-critical for non-AI tabs
      } finally {
        setIsLoadingSprints(false);
      }
    };

    void loadSprints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullName]);

  // ── Telegram status ──
  useEffect(() => {
    const loadTelegramStatus = async () => {
      try {
        const res = await userSettingsService.getTelegramSettings();
        setHasTelegramConfig(res.data.hasBotToken && !!res.data.chatId);
      } catch {
        setHasTelegramConfig(false);
      }
    };
    void loadTelegramStatus();
  }, []);

  const effectiveSprintId = selectedSprintId;
  const hasValidSprintId = isValidMongoObjectId(effectiveSprintId);
  const selectedSprint = sprints.find((s) => s.id === effectiveSprintId);

  const loadDocuments = async (sprintId: string) => {
    if (!sprintId || !isValidMongoObjectId(sprintId)) {
      setDocuments([]);
      return;
    }

    setIsLoadingDocuments(true);
    setError('');

    try {
      const documentResponse = await aiService.getDocuments(sprintId);
      setDocuments(documentResponse.data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load documents');
      setDocuments([]);
    } finally {
      setIsLoadingDocuments(false);
    }
  };

  useEffect(() => {
    if (!effectiveSprintId) {
      setDocuments([]);
      return;
    }
    void loadDocuments(effectiveSprintId);
  }, [effectiveSprintId]);

  const docsByType = useMemo(() => {
    const map = new Map<DocumentType, AiDocument>();
    for (const doc of documents) {
      if (!map.has(doc.type)) {
        map.set(doc.type, doc);
      }
    }
    return map;
  }, [documents]);

  const syncBeforeGenerate = async () => {
    if (!selectedProject) return;
    try {
      await integrationService.triggerSync(selectedProject.integrationId);
      if (fullName) {
        const sprintResponse = await sprintService.listByFullName(fullName);
        setSprints(sprintResponse.data);
      }
    } catch {
      // Sync failure should not block generation
    }
  };

  const generateDocument = async (type: DocumentType) => {
    if (!effectiveSprintId || !hasValidSprintId) {
      setError('Select a sprint before generating documents.');
      return;
    }

    setGeneratingType(type);
    setError('');

    try {
      await syncBeforeGenerate();

      if (type === 'sprint_summary') {
        await aiService.generateSprintSummary({ sprintId: effectiveSprintId, type, force: true });
      } else if (type === 'release_notes') {
        await aiService.generateReleaseNotes({ sprintId: effectiveSprintId, type, force: true });
      } else if (type === 'merge_activity') {
        await aiService.generateMergeActivity({ sprintId: effectiveSprintId, type, force: true });
      } else {
        await aiService.generateTechNotes({ sprintId: effectiveSprintId, type, force: true });
      }

      toast({
        title: 'Document generated',
        message: `${type.replace(/_/g, ' ')} generated successfully`,
        variant: 'success',
      });
      await loadDocuments(effectiveSprintId);
    } catch (generateError) {
      const message = generateError instanceof Error ? generateError.message : 'Failed to generate document';
      setError(message);
      toast({ title: 'Generation failed', message, variant: 'error' });
    } finally {
      setGeneratingType('');
    }
  };

  const regenerateExistingDocument = async (doc: AiDocument) => {
    if (!doc.id) {
      setError('Document id is missing for retry.');
      return;
    }

    setRetryingDocId(doc.id);
    setError('');
    try {
      await syncBeforeGenerate();
      await aiService.regenerateDocument(doc.id);
      toast({
        title: 'Document regenerated',
        message: `${doc.type.replace(/_/g, ' ')} regenerated`,
        variant: 'success',
      });
      if (effectiveSprintId) {
        await loadDocuments(effectiveSprintId);
      }
    } catch (regenerateError) {
      const message = regenerateError instanceof Error ? regenerateError.message : 'Failed to regenerate';
      setError(message);
      toast({ title: 'Regeneration failed', message, variant: 'error' });
    } finally {
      setRetryingDocId('');
    }
  };

  const handleSyncNow = async () => {
    if (!selectedProject) return;

    setIsSyncing(true);
    setError('');

    try {
      await integrationService.triggerSync(selectedProject.integrationId);
      toast({
        title: 'Sync completed',
        message: `Data synced for ${selectedProject.project.fullName}`,
        variant: 'success',
      });

      // Reload summary
      await loadSummary();

      // Reload active tab data
      setLoadedTabs(new Set());
      if (activeTab !== 'ai-docs' && activeTab !== 'ai-chat') {
        await loadTabData(activeTab, true);
      }

      // Reload sprints
      if (fullName) {
        const sprintResponse = await sprintService.listByFullName(fullName);
        const nextSprints = sprintResponse.data;
        setSprints(nextSprints);
        if (nextSprints.length > 0 && !selectedSprintId) {
          setSelectedSprintId(nextSprints[0].id);
        }
      }
    } catch (syncError) {
      const message = syncError instanceof Error ? syncError.message : 'Sync failed';
      setError(message);
      toast({ title: 'Sync failed', message, variant: 'error' });
    } finally {
      setIsSyncing(false);
    }
  };

  const publishDocuments = async () => {
    if (!effectiveSprintId || !hasValidSprintId) {
      setError('Select a valid sprint before publishing.');
      return;
    }
    if (documents.length === 0) {
      setError('Generate at least one document before publishing.');
      return;
    }

    setIsPublishing(true);
    setPublishResultUrl('');
    setError('');

    try {
      const documentIds = documents.map((doc) => doc.id).filter(Boolean);
      const response = await publishService.publish(effectiveSprintId, {
        target: 'telegram',
        documentIds,
      });
      setPublishResultUrl(response.data.url);
      toast({ title: 'Published', message: 'Message sent to Telegram', variant: 'success' });
    } catch (publishError) {
      const message = publishError instanceof Error ? publishError.message : 'Publish failed';
      setError(message);
      toast({ title: 'Publish failed', message, variant: 'error' });
    } finally {
      setIsPublishing(false);
    }
  };

  // ── No project selected ──
  if (!selectedProject) {
    return (
      <div className="py-8">
        <h1 className="text-3xl font-bold text-gray-900">Project Dashboard</h1>
        <div className="mt-8 rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/50 p-12 text-center">
          <FolderGit2 className="mx-auto h-12 w-12 text-gray-300" />
          <h2 className="mt-4 text-lg font-semibold text-gray-800">No project selected</h2>
          <p className="mt-2 text-sm text-gray-500">Pick a project to view its dashboard.</p>
          <Link
            to={ROUTES.PROJECT_PICKER}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 transition-colors"
          >
            <FolderGit2 className="h-4 w-4" />
            Select Project
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="py-8">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Project Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            <span className="font-medium text-gray-700">{selectedProject.project.fullName}</span>
            {' '}&middot;{' '}
            <span className="capitalize">{selectedProject.provider}</span>
          </p>
        </div>
        <button
          onClick={() => void handleSyncNow()}
          disabled={isSyncing}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-60 transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'Syncing...' : 'Sync Now'}
        </button>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Summary Bar ── */}
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
        {isLoadingSummary && !summary ? (
          <div className="flex items-center gap-3 text-sm text-gray-400">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Loading summary...
          </div>
        ) : summary ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <SummaryPill
              icon={CircleDot}
              label="Issues"
              values={[
                { count: summary.issues.open, text: 'open', color: 'text-green-600' },
                { count: summary.issues.closed, text: 'closed', color: 'text-gray-500' },
              ]}
            />
            <div className="h-6 w-px bg-gray-200" />
            <SummaryPill
              icon={GitPullRequest}
              label="Pull Requests"
              values={[
                { count: summary.pullRequests.open, text: 'open', color: 'text-green-600' },
                { count: summary.pullRequests.merged, text: 'merged', color: 'text-purple-600' },
                { count: summary.pullRequests.closed, text: 'closed', color: 'text-gray-500' },
              ]}
            />
            <div className="h-6 w-px bg-gray-200" />
            <SummaryPill
              icon={MilestoneIcon}
              label="Milestones"
              values={[
                { count: summary.milestones.open, text: 'open', color: 'text-green-600' },
                { count: summary.milestones.closed, text: 'closed', color: 'text-gray-500' },
              ]}
            />
            {summary.syncedAt && (
              <>
                <div className="h-6 w-px bg-gray-200" />
                <span className="text-xs text-gray-400">
                  Last synced: {new Date(summary.syncedAt).toLocaleString()}
                </span>
              </>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-400">
            No data yet. Hit "Sync Now" to fetch project data.
          </p>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="mt-6 border-b border-gray-200">
        <div className="flex gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => switchTab(tab.key)}
                className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-gray-900 text-gray-900'
                    : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Tab Content ── */}
      <div className="mt-6">
        {activeTab === 'issues' && (
          isLoadingTab && !issues ? (
            <Loading />
          ) : issues && issues.length > 0 ? (
            <IssuesTable issues={issues} />
          ) : (
            <EmptyTabState icon={CircleDot} text="No issues synced yet." onSync={() => void handleSyncNow()} isSyncing={isSyncing} />
          )
        )}

        {activeTab === 'pull-requests' && (
          isLoadingTab && !pullRequests ? (
            <Loading />
          ) : pullRequests && pullRequests.length > 0 ? (
            <PullRequestsTable prs={pullRequests} />
          ) : (
            <EmptyTabState icon={GitPullRequest} text="No pull requests synced yet." onSync={() => void handleSyncNow()} isSyncing={isSyncing} />
          )
        )}

        {activeTab === 'milestones' && (
          isLoadingTab && !milestones ? (
            <Loading />
          ) : milestones && milestones.length > 0 ? (
            <MilestonesList milestones={milestones} />
          ) : (
            <EmptyTabState icon={MilestoneIcon} text="No milestones synced yet." onSync={() => void handleSyncNow()} isSyncing={isSyncing} />
          )
        )}

        {activeTab === 'ai-docs' && (
          <AIDocumentsTab
            sprints={sprints}
            isLoadingSprints={isLoadingSprints}
            selectedSprintId={effectiveSprintId}
            onSelectSprint={setSelectedSprintId}
            hasValidSprintId={hasValidSprintId}
            selectedSprint={selectedSprint}
            isLoadingDocuments={isLoadingDocuments}
            documentConfigs={documentConfigs}
            docsByType={docsByType}
            generatingType={generatingType}
            retryingDocId={retryingDocId}
            onGenerate={(type) => void generateDocument(type)}
            onRegenerate={(doc) => void regenerateExistingDocument(doc)}
            hasTelegramConfig={hasTelegramConfig}
            isPublishing={isPublishing}
            documents={documents}
            publishResultUrl={publishResultUrl}
            onPublish={() => void publishDocuments()}
            onSync={() => void handleSyncNow()}
            isSyncing={isSyncing}
          />
        )}

        {activeTab === 'ai-chat' && (
          <ChatReportPanel fullName={fullName} hasTelegramConfig={hasTelegramConfig} />
        )}
      </div>
    </div>
  );
}

// ── Summary Pill ──

function SummaryPill({
  icon: Icon,
  label,
  values,
}: {
  icon: typeof CircleDot;
  label: string;
  values: Array<{ count: number; text: string; color: string }>;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-gray-400" />
      <span className="text-xs font-medium text-gray-700">{label}</span>
      <div className="flex items-center gap-1.5">
        {values.map((v, i) => (
          <span key={i} className={`text-xs ${v.color}`}>
            {v.count} {v.text}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Empty Tab State ──

function EmptyTabState({
  icon: Icon,
  text,
  onSync,
  isSyncing,
}: {
  icon: typeof CircleDot;
  text: string;
  onSync: () => void;
  isSyncing: boolean;
}) {
  return (
    <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 p-8 text-center">
      <Icon className="mx-auto h-8 w-8 text-gray-300" />
      <p className="mt-3 text-sm font-medium text-gray-600">{text}</p>
      <p className="mt-1 text-xs text-gray-400">
        Hit "Sync Now" to fetch data from your repository.
      </p>
      <button
        onClick={onSync}
        disabled={isSyncing}
        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-60 transition-colors"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
        {isSyncing ? 'Syncing...' : 'Sync Now'}
      </button>
    </div>
  );
}

// ── AI Documents Tab (extracted from original Documents page) ──

function AIDocumentsTab({
  sprints,
  isLoadingSprints,
  selectedSprintId,
  onSelectSprint,
  hasValidSprintId,
  selectedSprint,
  isLoadingDocuments,
  documentConfigs: configs,
  docsByType,
  generatingType,
  retryingDocId,
  onGenerate,
  onRegenerate,
  hasTelegramConfig,
  isPublishing,
  documents,
  publishResultUrl,
  onPublish,
  onSync,
  isSyncing,
}: {
  sprints: Sprint[];
  isLoadingSprints: boolean;
  selectedSprintId: string;
  onSelectSprint: (id: string) => void;
  hasValidSprintId: boolean;
  selectedSprint: Sprint | undefined;
  isLoadingDocuments: boolean;
  documentConfigs: Array<{ type: DocumentType; title: string; description: string }>;
  docsByType: Map<DocumentType, AiDocument>;
  generatingType: DocumentType | '';
  retryingDocId: string;
  onGenerate: (type: DocumentType) => void;
  onRegenerate: (doc: AiDocument) => void;
  hasTelegramConfig: boolean;
  isPublishing: boolean;
  documents: AiDocument[];
  publishResultUrl: string;
  onPublish: () => void;
  onSync: () => void;
  isSyncing: boolean;
}) {
  return (
    <>
      {/* Sprint Selector Cards */}
      <div>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
            Select Sprint
          </h2>
          {sprints.length > 0 && (
            <span className="text-xs text-gray-400">{sprints.length} sprint{sprints.length !== 1 ? 's' : ''}</span>
          )}
        </div>

        {isLoadingSprints ? (
          <div className="mt-3 flex items-center gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 w-64 shrink-0 animate-pulse rounded-xl bg-gray-100" />
            ))}
          </div>
        ) : sprints.length === 0 ? (
          <div className="mt-3 rounded-xl border-2 border-dashed border-gray-200 bg-gray-50/50 p-8 text-center">
            <Layers className="mx-auto h-8 w-8 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-600">No sprints found</p>
            <p className="mt-1 text-xs text-gray-400">
              Hit "Sync Now" to fetch issues and auto-generate sprints from your repository.
            </p>
            <button
              onClick={onSync}
              disabled={isSyncing}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-60 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync & Generate Sprints'}
            </button>
          </div>
        ) : (
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
            {sprints.map((sprint) => {
              const isSelected = sprint.id === selectedSprintId;
              const statusColor = getStatusColor(sprint.status);
              const total = sprint.totalItems || 0;
              const done = sprint.completedItems || 0;
              const carryover = sprint.carryOverItems || 0;
              const progress = total > 0 ? Math.round((done / total) * 100) : 0;

              return (
                <button
                  key={sprint.id}
                  onClick={() => onSelectSprint(sprint.id)}
                  className={`group relative flex w-64 shrink-0 flex-col rounded-xl border-2 p-4 text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-gray-900 bg-gray-900 text-white shadow-lg shadow-gray-900/20'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`text-sm font-semibold leading-tight ${isSelected ? 'text-white' : 'text-gray-900'}`}>
                      {sprint.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : `${statusColor.bg} ${statusColor.text}`
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : statusColor.dot}`} />
                      {sprint.status}
                    </span>
                  </div>

                  <div className={`mt-2 flex items-center gap-1 text-[11px] ${isSelected ? 'text-gray-300' : 'text-gray-400'}`}>
                    <Calendar className="h-3 w-3" />
                    <span>{formatDate(sprint.startDate)} — {formatDate(sprint.endDate)}</span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <div className={`h-1.5 flex-1 overflow-hidden rounded-full ${isSelected ? 'bg-white/20' : 'bg-gray-100'}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${isSelected ? 'bg-emerald-400' : 'bg-emerald-500'}`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className={`text-[11px] font-semibold tabular-nums ${isSelected ? 'text-gray-300' : 'text-gray-500'}`}>
                      {progress}%
                    </span>
                  </div>

                  <div className={`mt-2 flex items-center gap-3 text-[11px] ${isSelected ? 'text-gray-300' : 'text-gray-500'}`}>
                    <span className="flex items-center gap-1">
                      <Layers className="h-3 w-3" />
                      {total} items
                    </span>
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {done} done
                    </span>
                    {carryover > 0 && (
                      <span className="flex items-center gap-1 text-amber-500">
                        <ArrowRightLeft className="h-3 w-3" />
                        {carryover}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Document Generation Cards */}
      {hasValidSprintId && (
        <>
          <div className="mt-8">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                AI Documents
                {selectedSprint && (
                  <span className="ml-2 normal-case tracking-normal text-gray-500">
                    for {selectedSprint.name}
                  </span>
                )}
              </h2>
            </div>

            {isLoadingDocuments ? (
              <div className="mt-4 rounded-xl border border-gray-200 bg-white py-12">
                <Loading />
              </div>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {configs.map(({ type, title, description }) => {
                  const doc = docsByType.get(type);
                  const isGenerating = generatingType === type;
                  const isRetrying = !!doc?.id && retryingDocId === doc.id;
                  const modelName = doc?.aiModel || doc?.model || '';

                  return (
                    <div
                      key={type}
                      className="group rounded-xl border border-gray-200 bg-white transition-shadow hover:shadow-md"
                    >
                      <div className="flex items-start justify-between border-b border-gray-100 p-4">
                        <div className="flex items-start gap-3">
                          <div className={`rounded-lg p-2 ${doc ? 'bg-emerald-50' : 'bg-gray-50'}`}>
                            <FileText className={`h-5 w-5 ${doc ? 'text-emerald-600' : 'text-gray-400'}`} />
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
                            <p className="mt-0.5 text-xs text-gray-400">{description}</p>
                          </div>
                        </div>
                        {doc && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
                            Generated
                          </span>
                        )}
                      </div>

                      <div className="p-4">
                        {doc ? (
                          <>
                            <div className="max-h-40 overflow-auto rounded-lg bg-gray-50 p-3">
                              <pre className="whitespace-pre-wrap text-xs leading-relaxed text-gray-600">
                                {doc.content}
                              </pre>
                            </div>
                            <div className="mt-2 flex items-center gap-3 text-[10px] text-gray-400">
                              {modelName && <span>Model: {modelName}</span>}
                              <span>Tokens: {doc.tokens ?? 0}</span>
                              {doc.latencyMs != null && <span>{doc.latencyMs}ms</span>}
                              <span>{new Date(doc.createdAt).toLocaleString()}</span>
                            </div>
                          </>
                        ) : (
                          <div className="rounded-lg bg-gray-50 py-6 text-center">
                            <Sparkles className="mx-auto h-6 w-6 text-gray-300" />
                            <p className="mt-2 text-xs text-gray-400">Not generated yet</p>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 border-t border-gray-100 p-3">
                        <button
                          onClick={() => onGenerate(type)}
                          disabled={!!generatingType || !!retryingDocId}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                        >
                          <Sparkles className={`h-3.5 w-3.5 ${isGenerating ? 'animate-pulse' : ''}`} />
                          {isGenerating ? 'Generating...' : doc ? 'Regenerate' : 'Generate'}
                        </button>
                        {doc && (
                          <button
                            onClick={() => onRegenerate(doc)}
                            disabled={!!generatingType || isRetrying}
                            className="flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
                          >
                            <RefreshCw className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
                            Retry
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Telegram Publish */}
          <div className="mt-8 rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Publish to Telegram</h2>
                <p className="mt-0.5 text-xs text-gray-400">
                  Send all generated documents to your Telegram bot.
                </p>
              </div>
              {hasTelegramConfig ? (
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-600">
                  Connected
                </span>
              ) : (
                <Link
                  to={ROUTES.SETTINGS}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Configure
                </Link>
              )}
            </div>

            <div className="mt-4 flex items-center gap-3">
              <button
                onClick={onPublish}
                disabled={isPublishing || documents.length === 0 || !hasTelegramConfig}
                className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
              >
                {isPublishing ? 'Sending...' : 'Send to Telegram'}
              </button>
              {publishResultUrl && (
                <a
                  href={publishResultUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-primary hover:underline"
                >
                  View published message
                </a>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
