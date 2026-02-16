export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
  },
  USERS: {
    BASE: '/users',
    BY_ID: (id: string) => `/users/${id}`,
    PROFILE: '/users/profile',
  },
  REPOS: {
    BASE: '/repos',
    BY_OWNER: (owner: string, repo: string) => `/repos/${owner}/${repo}`,
  },
  INTEGRATIONS: {
    BASE: '/integrations',
    HEALTH: '/integrations/health',
    BY_ID: (id: string) => `/integrations/${id}`,
    ORGS: (id: string) => `/integrations/${id}/orgs`,
    REPOS: (id: string) => `/integrations/${id}/repos`,
    SELECTED_REPOS: (id: string) => `/integrations/${id}/repos/selected`,
    LABELS: (id: string) => `/integrations/${id}/labels`,
    MAPPINGS: (id: string) => `/integrations/${id}/mappings`,
    AUTO_DETECT_MAPPINGS: (id: string) => `/integrations/${id}/mappings/auto-detect`,
    MAPPING_BY_ID: (id: string, mappingId: string) => `/integrations/${id}/mappings/${mappingId}`,
    SYNC_TRIGGER: (id: string) => `/integrations/${id}/sync`,
    SYNC_STATUS: (id: string) => `/integrations/${id}/sync/status`,
    SYNC_HISTORY: (id: string) => `/integrations/${id}/sync/history`,
    SYNC_SCHEDULE: (id: string) => `/integrations/${id}/sync/schedule`,
    SYNC_WORKER_HEALTH: '/integrations/sync/worker/health',
  },
  SYNC: {
    TRIGGER: (owner: string, repo: string) => `/sync/${owner}/${repo}`,
    STATUS: (syncId: string) => `/sync/${syncId}/status`,
  },
  SPRINTS: {
    LIST: (owner: string, repo: string) => `/sprints/${owner}/${repo}`,
    LIST_BY_FULL_NAME: (fullName: string) => `/sprints/by-repo?fullName=${encodeURIComponent(fullName)}`,
    DETAIL: (owner: string, repo: string, sprintId: string) =>
      `/sprints/${owner}/${repo}/${sprintId}`,
    DETAIL_BY_FULL_NAME: (fullName: string, sprintId: string) =>
      `/sprints/by-repo/${sprintId}?fullName=${encodeURIComponent(fullName)}`,
    ITEMS: (owner: string, repo: string, sprintId: string) =>
      `/sprints/${owner}/${repo}/${sprintId}/items`,
  },
  AI: {
    SPRINT_SUMMARY: '/ai/sprint-summary',
    RELEASE_NOTES: '/ai/release-notes',
    TECH_NOTES: '/ai/tech-notes',
    MERGE_ACTIVITY: '/ai/merge-activity',
    REGENERATE_DOCUMENT: (docId: string) => `/ai/documents/${docId}/regenerate`,
  },
  DOCUMENTS: {
    BY_SPRINT: (sprintId: string) => `/documents/${sprintId}`,
    BY_ID: (docId: string) => `/documents/doc/${docId}`,
  },
  PUBLISH: {
    EXECUTE: (sprintId: string) => `/publish/${sprintId}`,
  },
  USER_SETTINGS: {
    TELEGRAM: '/user-settings/telegram',
    TELEGRAM_TEST: '/user-settings/telegram/test',
  },
  RISKS: {
    BY_SPRINT: (sprintId: string) => `/risks/${sprintId}`,
  },
  PROJECT: {
    ISSUES: (fullName: string, state?: string) =>
      `/project/by-repo/issues?fullName=${encodeURIComponent(fullName)}${state ? `&state=${state}` : ''}`,
    PULL_REQUESTS: (fullName: string, state?: string) =>
      `/project/by-repo/pull-requests?fullName=${encodeURIComponent(fullName)}${state ? `&state=${state}` : ''}`,
    MILESTONES: (fullName: string, state?: string) =>
      `/project/by-repo/milestones?fullName=${encodeURIComponent(fullName)}${state ? `&state=${state}` : ''}`,
    SUMMARY: (fullName: string) =>
      `/project/by-repo/summary?fullName=${encodeURIComponent(fullName)}`,
    CHAT_REPORT: '/project/chat-report',
    CHAT_REPORT_TELEGRAM: '/project/chat-report/telegram',
  },
  ANALYTICS: {
    SPRINT_TRENDS: (owner: string, repo: string) => `/analytics/sprints/${owner}/${repo}/trends`,
    RISKS: (owner: string, repo: string) => `/analytics/risks/${owner}/${repo}`,
    TEAM: (owner: string, repo: string) => `/analytics/team/${owner}/${repo}`,
    SPRINT_COMPARISON: (owner: string, repo: string) => `/analytics/sprints/${owner}/${repo}/comparison`,
    SPRINT_TRENDS_BY_FULL_NAME: (fullName: string) => `/analytics/by-repo/trends?fullName=${encodeURIComponent(fullName)}`,
    RISKS_BY_FULL_NAME: (fullName: string) => `/analytics/by-repo/risks?fullName=${encodeURIComponent(fullName)}`,
    TEAM_BY_FULL_NAME: (fullName: string) => `/analytics/by-repo/team?fullName=${encodeURIComponent(fullName)}`,
    SPRINT_COMPARISON_BY_FULL_NAME: (fullName: string) => `/analytics/by-repo/comparison?fullName=${encodeURIComponent(fullName)}`,
  },
} as const;
