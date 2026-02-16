export const APP_CONSTANTS = {
  STORAGE_KEYS: {
    AUTH_TOKEN: 'auth_token',
    REFRESH_TOKEN: 'refresh_token',
    AUTH_USER: 'auth_user',
    THEME: 'theme',
    GITHUB_TOKEN: 'github_token',
    SELECTED_INTEGRATION_PROJECT: 'selected_integration_project',
  },
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
  },
} as const;

export const ROUTES = {
  HOME: '/',
  DASHBOARD: '/dashboard',
  REPOS: '/repos',
  INTEGRATED_REPOS: '/integrated-repos',
  SPRINT_DETAIL: '/sprints/:owner/:repo/:sprintId',
  DOCUMENTS: '/documents',
  REPORTS: '/reports',
  SETTINGS: '/settings',
  INTEGRATIONS: '/integrations',
  INTEGRATION_SETUP: '/integrations/setup/:provider',
  PROJECT_PICKER: '/project-picker',
  LOGIN: '/login',
  REGISTER: '/register',
} as const;
