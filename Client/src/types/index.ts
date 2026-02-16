// Generic API Types

export interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Auth Types

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthSession extends AuthTokens {
  user: User;
}
// â”€â”€ GitHub Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export interface Repo {
  id: string;
  owner: string;
  name: string;
  fullName: string;
  description?: string;
  url: string;
  syncedAt: string | null;
}

export interface GitHubIssue {
  id: string;
  number: number;
  title: string;
  state: 'open' | 'closed';
  labels: string[];
  assignees: string[];
  createdAt: string;
  closedAt: string | null;
  url: string;
}

export interface GitHubPullRequest {
  id: string;
  number: number;
  title: string;
  body?: string;
  state: 'open' | 'closed' | 'merged';
  author: string;
  labels: string[];
  mergedAt: string | null;
  mergedBy?: string;
  reviewers?: string[];
  commitCount?: number;
  commits?: Array<{ sha: string; message: string; author: string; date: string }>;
  additions?: number;
  deletions?: number;
  changedFiles?: number;
  sourceBranch?: string;
  targetBranch?: string;
  linkedIssues: number[];
  url: string;
}

// â”€â”€ Sprint Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export type SprintStatus = 'active' | 'completed' | 'planned';
export type SprintItemStatus = 'planned' | 'done' | 'carryover';

export interface Sprint {
  id: string;
  repoId: string;
  name: string;
  startDate: string;
  endDate: string;
  status: SprintStatus;
  totalItems: number;
  completedItems: number;
  carryOverItems: number;
}

export interface SprintItem {
  id: string;
  sprintId: string;
  issueNumber: number;
  title: string;
  status: SprintItemStatus;
  labels: string[];
  assignees: string[];
}

export interface SprintDetail extends Sprint {
  items: SprintItem[];
  mergedPRs: GitHubPullRequest[];
  healthScore: number;
  risks: RiskAlert[];
}

// â”€â”€ AI Document Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export type DocumentType = 'sprint_summary' | 'release_notes' | 'tech_notes' | 'merge_activity';

export interface AiDocument {
  id: string;
  sprintId: string;
  type: DocumentType;
  content: string;
  aiModel?: string;
  model?: string;
  tokens: number;
  latencyMs?: number;
  promptVersion?: string;
  generationMeta?: Record<string, unknown>;
  createdAt: string;
  updatedAt?: string;
}

export interface GenerateRequest {
  sprintId: string;
  type: DocumentType;
  force?: boolean;
}

export interface GenerateResponse {
  document: AiDocument;
}

// â”€â”€ Risk Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';
export type RiskType =
  | 'high_carryover'
  | 'long_running_issue'
  | 'late_merge'
  | 'blocked_items'
  | 'inactive_issue';

export interface RiskAlert {
  id: string;
  sprintId: string;
  type: RiskType;
  severity: RiskSeverity;
  title: string;
  description: string;
}

// â”€â”€ Sync Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export type SyncStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface SyncRun {
  id: string;
  repoId: string;
  status: SyncStatus;
  issuesSynced: number;
  prsSynced: number;
  startedAt: string;
  endedAt: string | null;
  error?: string;
}

// â”€â”€ Publish Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export type PublishTarget = 'commit' | 'discussion' | 'issue_comment' | 'wiki' | 'telegram';

export interface TelegramSettings {
  chatId: string;
  hasBotToken: boolean;
}

export interface PublishRequest {
  documentIds?: string[];
  target: PublishTarget;
  integrationId?: string;
  repoFullName?: string;
  branch?: string;
  path?: string;
  issueNumber?: number;
  title?: string;
  discussionCategory?: string;
}

export interface PublishResponse {
  target: PublishTarget;
  status: 'published';
  url: string;
  repoFullName?: string;
  path?: string;
  branch?: string;
  issueNumber?: number;
  commitSha?: string;
  integrationId?: string;
  documentCount: number;
  publishedAt: string;
}

// ── Milestone Types ──────────────────────────────────────────────────────────────────────

export interface Milestone {
  id: string;
  number: number;
  title: string;
  description?: string;
  state: 'open' | 'closed';
  dueOn: string | null;
  closedAt: string | null;
  openIssues: number;
  closedIssues: number;
  url: string;
}

// ── Chat Report Types ────────────────────────────────────────────────────────────────────

export interface ChatReportResponse {
  report: string;
  title: string;
  generatedAt: string;
  model: string;
  tokens: number;
  latencyMs: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  title?: string;
  timestamp: number;
  model?: string;
  tokens?: number;
  latencyMs?: number;
}

// ── Dashboard Types ──────────────────────────────────────────────────────────────────────

export interface DashboardSummary {
  repo: string;
  syncedAt: string | null;
  issues: { open: number; closed: number };
  pullRequests: { open: number; merged: number; closed: number };
  milestones: { open: number; closed: number };
}

