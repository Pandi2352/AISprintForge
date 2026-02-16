export type IntegrationProvider =
  | 'github'
  | 'gitlab';

export type IntegrationConnectionStatus =
  | 'connected'
  | 'not-connected'
  | 're-auth-required'
  | 'syncing'
  | 'error';

export interface IntegrationConnection {
  id: string;
  provider: IntegrationProvider;
  status: IntegrationConnectionStatus;
  displayName: string;
  scopes: string[];
  metadata: Record<string, unknown> & {
    scopeSource?: 'x-oauth-scopes' | 'x-accepted-github-permissions' | 'unavailable';
    permissionHints?: string[];
    githubPermissions?: {
      source: 'x-oauth-scopes' | 'x-accepted-github-permissions' | 'unavailable';
      scopes: string[];
      hints: Array<{
        key: string;
        access: 'read' | 'write' | 'admin' | 'unknown';
        raw: string;
      }>;
      display: string[];
    };
  };
  connectedAt: string | null;
  lastSyncAt: string | null;
  selectedRepoCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationHealth {
  total: number;
  connected: number;
  byStatus: Record<string, number>;
}

export interface IntegrationOrg {
  id: string;
  login: string;
  name: string;
  type: 'personal' | 'organization';
  avatarUrl?: string;
}

export interface IntegrationRepository {
  id?: string;
  externalId: string;
  name: string;
  fullName: string;
  owner?: string;
  visibility: string;
  description?: string;
  stars?: number;
  updatedAt?: string;
  isSelected?: boolean;
  selectedLabels?: string[];
  isActive?: boolean;
}

export interface IntegrationRepoListResponse {
  items: IntegrationRepository[];
  total: number;
  page: number;
  limit: number;
}

export interface IntegrationMapping {
  id: string;
  sourceLabel: string;
  sourceType: string;
  sprintForgeType: string;
  description: string;
  isAutoDetected: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SyncFrequency = 'realtime' | 'hourly' | 'daily' | 'weekly' | 'manual';

export interface IntegrationSyncSchedule {
  id: string;
  frequency: SyncFrequency;
  cronExpression: string;
  timeOfDay: string;
  timezone: string;
  isEnabled: boolean;
  nextRunAt: string | null;
  lastRunAt?: string | null;
  lastSuccessAt?: string | null;
  lastFailureAt?: string | null;
  consecutiveFailures?: number;
  lastError?: string;
  failureAlert?: string;
  workerStatus?: 'idle' | 'running' | 'healthy' | 'degraded';
  lastWorkerHeartbeatAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationSyncWorkerHealth {
  status: 'healthy' | 'running' | 'degraded' | 'stale' | 'disabled';
  workerDisabled: boolean;
  tickInProgress: boolean;
  intervalMs: number;
  lastTickAt: string | null;
  lastSuccessAt: string | null;
  lastError: string;
  lastSummary: {
    startedAt: string;
    endedAt: string;
    dueSchedules: number;
    processed: number;
    failed: number;
  } | null;
}

export interface IntegrationSyncRun {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  projectsProcessed: number;
  itemsProcessed: number;
  error: string;
  errorType?: string;
  errorCode?: string;
  durationMs?: number;
  sourceMetadata?: Record<string, unknown>;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationSyncHistory {
  items: IntegrationSyncRun[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateIntegrationPayload {
  provider: IntegrationProvider;
  displayName?: string;
  accessToken?: string;
  metadata?: Record<string, unknown>;
}

export interface SaveSelectedReposPayload {
  repos: Array<{
    externalId: string;
    name: string;
    fullName: string;
    visibility: string;
    description?: string;
    stars?: number;
    selectedLabels?: string[];
  }>;
}

export interface CreateMappingPayload {
  sourceLabel: string;
  sourceType: string;
  sprintForgeType: string;
  description?: string;
}

export interface UpdateSyncSchedulePayload {
  frequency: SyncFrequency;
  cronExpression?: string;
  timeOfDay?: string;
  timezone?: string;
  isEnabled?: boolean;
}
