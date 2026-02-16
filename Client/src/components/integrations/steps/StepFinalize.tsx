import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, RefreshCw } from 'lucide-react';
import { StepIndicator } from './StepIndicator';
import { Button, Loading } from '@/components/common';
import { ROUTES } from '@/constants';
import { integrationService } from '@/services';
import type {
  IntegrationConnection,
  IntegrationSyncRun,
  IntegrationSyncSchedule,
  IntegrationSyncWorkerHealth,
  SyncFrequency,
} from '@/types/integration';

interface Props {
  provider: string;
  providerName: string;
  integrationId?: string;
  onBack: () => void;
}

const frequencyOptions: SyncFrequency[] = ['manual', 'hourly', 'daily', 'weekly', 'realtime'];

export function StepFinalize({ providerName, integrationId, onBack }: Props) {
  const navigate = useNavigate();

  const [integration, setIntegration] = useState<IntegrationConnection | null>(null);
  const [selectedRepoCount, setSelectedRepoCount] = useState(0);
  const [mappingCount, setMappingCount] = useState(0);
  const [schedule, setSchedule] = useState<IntegrationSyncSchedule | null>(null);
  const [latestSync, setLatestSync] = useState<IntegrationSyncRun | null>(null);
  const [workerHealth, setWorkerHealth] = useState<IntegrationSyncWorkerHealth | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      if (!integrationId) {
        return;
      }

      setIsLoading(true);
      setError('');

      try {
        const [
          integrationResponse,
          selectedReposResponse,
          mappingsResponse,
          scheduleResponse,
          syncStatusResponse,
          workerHealthResponse,
        ] = await Promise.all([
          integrationService.getById(integrationId),
          integrationService.listSelectedRepos(integrationId),
          integrationService.listMappings(integrationId),
          integrationService.getSyncSchedule(integrationId),
          integrationService.getSyncStatus(integrationId),
          integrationService.getSyncWorkerHealth(),
        ]);

        setIntegration(integrationResponse.data);
        setSelectedRepoCount(selectedReposResponse.data.length);
        setMappingCount(mappingsResponse.data.length);
        setSchedule(scheduleResponse.data);
        setLatestSync(syncStatusResponse.data);
        setWorkerHealth(workerHealthResponse.data);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load finalize data');
      } finally {
        setIsLoading(false);
      }
    };

    void loadData();
  }, [integrationId]);

  const updateScheduleField = (updates: Partial<IntegrationSyncSchedule>) => {
    setSchedule((current) => (current ? { ...current, ...updates } : current));
  };

  const handleStartSync = async () => {
    if (!integrationId || !schedule) {
      setError('Integration setup is incomplete.');
      return;
    }

    setIsSyncing(true);
    setError('');

    try {
      const scheduleResponse = await integrationService.updateSyncSchedule(integrationId, {
        frequency: schedule.frequency,
        timeOfDay: schedule.timeOfDay,
        timezone: schedule.timezone,
        isEnabled: schedule.isEnabled,
      });
      setSchedule(scheduleResponse.data);

      const syncResponse = await integrationService.triggerSync(integrationId);
      setLatestSync(syncResponse.data);
      const scheduleState = await integrationService.getSyncSchedule(integrationId);
      setSchedule(scheduleState.data);
    } catch (syncError) {
      setError(syncError instanceof Error ? syncError.message : 'Sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  const scheduleText =
    schedule?.frequency === 'manual'
      ? 'Manual trigger'
      : `${schedule?.frequency} at ${schedule?.timeOfDay ?? '02:00'} (${schedule?.timezone ?? 'UTC'})`;

  return (
    <div className="mx-auto max-w-3xl">
      <StepIndicator current={4} />

      <div className="mb-2 text-center text-sm font-semibold text-primary">Step 4: Finalize</div>
      <div className="mb-8 text-center text-sm text-gray-500">100% Completed</div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-xl border border-gray-200 bg-white py-16">
          <Loading size="lg" />
        </div>
      ) : (
        <>
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <Check className="h-8 w-8 text-green-600" />
            </div>
            <h1 className="mb-2 text-3xl font-bold text-gray-900">Everything is ready!</h1>
            <p className="text-gray-600">
              {providerName} configuration is complete. Set sync schedule and start first sync.
            </p>
          </div>

          <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6">
            <h3 className="mb-6 font-semibold text-gray-900">Configuration Summary</h3>

            <div className="mb-6 flex items-center justify-between border-b border-gray-200 pb-6">
              <div className="flex items-center">
                <div className="mr-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50">
                  <svg className="h-6 w-6 text-primary" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                  </svg>
                </div>
                <div>
                  <div className="font-medium text-gray-700">{providerName} Source</div>
                  <div className="text-xs text-gray-500">{integration?.displayName}</div>
                </div>
              </div>
              <div className="flex flex-1 items-center justify-center">
                <div className="max-w-xs flex-1 border-t border-dashed border-gray-300" />
                <ChevronRight className="mx-2 h-5 w-5 text-gray-400" />
                <div className="max-w-xs flex-1 border-t border-dashed border-gray-300" />
              </div>
              <div className="flex items-center">
                <div className="font-medium text-gray-700">SprintForge AI</div>
                <div className="ml-4 flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50">
                  <svg className="h-6 w-6 text-primary" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3 12v3c0 1.657 3.134 3 7 3s7-1.343 7-3v-3c0 1.657-3.134 3-7 3s-7-1.343-7-3z" />
                    <path d="M3 7v3c0 1.657 3.134 3 7 3s7-1.343 7-3V7c0 1.657-3.134 3-7 3S3 8.657 3 7z" />
                    <path d="M17 5c0 1.657-3.134 3-7 3S3 6.657 3 5s3.134-3 7-3 7 1.343 7 3z" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-gray-50 p-4">
                <div className="mb-1 text-xs font-semibold text-gray-500">SOURCE SELECTION</div>
                <div className="font-semibold text-gray-900">{selectedRepoCount} Project(s) Selected</div>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <div className="mb-1 text-xs font-semibold text-gray-500">MAPPING STATUS</div>
                <div className="font-semibold text-gray-900">{mappingCount} Mapping(s) Configured</div>
              </div>
            </div>

            <div className="mb-6 rounded-lg border border-gray-200 p-4">
              <h4 className="mb-3 text-sm font-semibold text-gray-900">Sync Schedule</h4>
              <div className="grid grid-cols-3 gap-3">
                <select
                  value={schedule?.frequency ?? 'manual'}
                  onChange={(event) =>
                    updateScheduleField({ frequency: event.target.value as SyncFrequency })
                  }
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {frequencyOptions.map((frequency) => (
                    <option key={frequency} value={frequency}>
                      {frequency}
                    </option>
                  ))}
                </select>

                <input
                  type="time"
                  value={schedule?.timeOfDay ?? '02:00'}
                  onChange={(event) => updateScheduleField({ timeOfDay: event.target.value })}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />

                <input
                  type="text"
                  value={schedule?.timezone ?? 'UTC'}
                  onChange={(event) => updateScheduleField({ timezone: event.target.value })}
                  placeholder="Timezone"
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <label className="mt-3 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={schedule?.isEnabled ?? true}
                  onChange={(event) => updateScheduleField({ isEnabled: event.target.checked })}
                />
                Enable schedule
              </label>
              <p className="mt-2 text-xs text-gray-500">Current: {scheduleText}</p>
            </div>

            <div className="flex items-center rounded-lg bg-blue-50 p-4">
              <svg className="mr-3 h-5 w-5 text-primary" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                <path
                  fillRule="evenodd"
                  d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="text-sm font-medium text-gray-700">
                Latest sync: {latestSync ? latestSync.status : 'not started'}
              </span>
            </div>
            {latestSync && (
              <p className="mt-2 text-xs text-gray-500">
                {latestSync.durationMs ? `Duration: ${latestSync.durationMs} ms. ` : ''}
                {latestSync.status === 'failed' && latestSync.errorType
                  ? `Error type: ${latestSync.errorType}. `
                  : ''}
                {latestSync.error ? `Details: ${latestSync.error}` : ''}
              </p>
            )}
            {schedule && (
              <p className="mt-2 text-xs text-gray-500">
                Next run: {schedule.nextRunAt ? new Date(schedule.nextRunAt).toLocaleString() : 'manual'}.
                {` `}
                Worker: {schedule.workerStatus ?? 'idle'}.
                {` `}
                Consecutive failures: {schedule.consecutiveFailures ?? 0}.
              </p>
            )}
            {schedule?.failureAlert && (
              <p className="mt-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700">
                {schedule.failureAlert}
              </p>
            )}
            {workerHealth && (
              <p className="mt-2 text-xs text-gray-500">
                Worker health: {workerHealth.status}.
                {` `}
                Last tick:{' '}
                {workerHealth.lastTickAt ? new Date(workerHealth.lastTickAt).toLocaleString() : 'N/A'}.
                {workerHealth.lastError ? ` Error: ${workerHealth.lastError}` : ''}
              </p>
            )}
          </div>

          <Button
            variant="primary"
            className="mb-3 w-full py-4"
            onClick={handleStartSync}
            isLoading={isSyncing}
            disabled={!integrationId}
          >
            <RefreshCw className="mr-2 h-5 w-5" />
            Save Schedule & Start First Sync
          </Button>

          <div className="mb-6 grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => navigate(ROUTES.INTEGRATIONS)}>
              Save & Exit
            </Button>
            <Button variant="outline" onClick={onBack}>
              Edit Settings
            </Button>
          </div>

          <p className="text-center text-xs text-gray-500">
            By starting the sync, you agree to our{' '}
            <a href="#" className="text-primary underline hover:text-primary-dark">
              Terms of Service
            </a>
          </p>
        </>
      )}
    </div>
  );
}
