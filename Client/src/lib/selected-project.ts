import { useCallback, useSyncExternalStore } from 'react';
import { APP_CONSTANTS } from '@/constants';

export interface SelectedIntegrationProjectContext {
  integrationId: string;
  provider: string;
  connectionDisplayName?: string;
  project: {
    externalId?: string;
    name: string;
    fullName: string;
    owner?: string;
  };
  selectedAt: string;
}

function normalizeContext(
  value: Partial<SelectedIntegrationProjectContext>,
): SelectedIntegrationProjectContext | null {
  if (!value.integrationId || !value.provider || !value.project?.fullName || !value.project?.name) {
    return null;
  }

  return {
    integrationId: value.integrationId,
    provider: value.provider,
    connectionDisplayName: value.connectionDisplayName ?? '',
    project: {
      externalId: value.project.externalId ?? '',
      name: value.project.name,
      fullName: value.project.fullName,
      owner: value.project.owner ?? '',
    },
    selectedAt: value.selectedAt ?? new Date().toISOString(),
  };
}

export function getSelectedIntegrationProject(): SelectedIntegrationProjectContext | null {
  const raw = localStorage.getItem(APP_CONSTANTS.STORAGE_KEYS.SELECTED_INTEGRATION_PROJECT);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<SelectedIntegrationProjectContext>;
    return normalizeContext(parsed);
  } catch {
    localStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.SELECTED_INTEGRATION_PROJECT);
    return null;
  }
}

export function setSelectedIntegrationProject(
  value: Partial<SelectedIntegrationProjectContext>,
): SelectedIntegrationProjectContext | null {
  const normalized = normalizeContext(value);
  if (!normalized) {
    return null;
  }

  localStorage.setItem(
    APP_CONSTANTS.STORAGE_KEYS.SELECTED_INTEGRATION_PROJECT,
    JSON.stringify(normalized),
  );

  notifyProjectChange();
  return normalized;
}

export function clearSelectedIntegrationProject() {
  localStorage.removeItem(APP_CONSTANTS.STORAGE_KEYS.SELECTED_INTEGRATION_PROJECT);
  notifyProjectChange();
}

// ── Reactive hook ──────────────────────────────────────────────

const PROJECT_CHANGE_EVENT = 'sprintforge:project-changed';

let snapshotVersion = 0;

function notifyProjectChange() {
  snapshotVersion += 1;
  window.dispatchEvent(new CustomEvent(PROJECT_CHANGE_EVENT));
}

function subscribeToProjectChanges(callback: () => void) {
  window.addEventListener(PROJECT_CHANGE_EVENT, callback);
  return () => window.removeEventListener(PROJECT_CHANGE_EVENT, callback);
}

function getSnapshotVersion() {
  return snapshotVersion;
}

/**
 * React hook that re-renders whenever the selected project changes.
 * Works across components without React context.
 */
export function useSelectedProject(): SelectedIntegrationProjectContext | null {
  const version = useSyncExternalStore(subscribeToProjectChanges, getSnapshotVersion);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback(() => getSelectedIntegrationProject(), [version])();
}
