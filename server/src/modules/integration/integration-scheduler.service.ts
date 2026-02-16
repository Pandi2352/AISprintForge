import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { IntegrationService } from './integration.service.js';

export interface SchedulerTickSummary {
  startedAt: string;
  endedAt: string;
  dueSchedules: number;
  processed: number;
  failed: number;
}

@Injectable()
export class IntegrationSchedulerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IntegrationSchedulerService.name);
  private readonly tickIntervalMs = 60_000;
  private readonly maxSchedulesPerTick = 10;
  private timer: NodeJS.Timeout | null = null;
  private tickInProgress = false;
  private workerDisabled = false;
  private lastTickAt: Date | null = null;
  private lastSuccessAt: Date | null = null;
  private lastError = '';
  private lastSummary: SchedulerTickSummary | null = null;

  constructor(private readonly integrationService: IntegrationService) {}

  onModuleInit() {
    this.workerDisabled = process.env.DISABLE_SYNC_WORKER === 'true';
    if (this.workerDisabled) {
      this.logger.warn('Sync worker is disabled via DISABLE_SYNC_WORKER=true');
      return;
    }

    this.timer = setInterval(() => {
      void this.runTick('interval');
    }, this.tickIntervalMs);

    void this.runTick('startup');
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  getHealth() {
    const now = Date.now();
    const staleMs = this.lastTickAt ? now - this.lastTickAt.getTime() : Number.POSITIVE_INFINITY;
    const staleThresholdMs = this.tickIntervalMs * 3;

    const status = this.workerDisabled
      ? 'disabled'
      : this.tickInProgress
        ? 'running'
        : this.lastError
          ? 'degraded'
          : staleMs > staleThresholdMs
            ? 'stale'
            : 'healthy';

    return {
      status,
      workerDisabled: this.workerDisabled,
      tickInProgress: this.tickInProgress,
      intervalMs: this.tickIntervalMs,
      lastTickAt: this.lastTickAt?.toISOString() ?? null,
      lastSuccessAt: this.lastSuccessAt?.toISOString() ?? null,
      lastError: this.lastError,
      lastSummary: this.lastSummary,
    };
  }

  private async runTick(source: 'startup' | 'interval') {
    if (this.workerDisabled || this.tickInProgress) {
      return;
    }

    this.tickInProgress = true;
    const startedAt = new Date();
    this.lastTickAt = startedAt;

    try {
      const result = await this.integrationService.runDueScheduledSyncs(this.maxSchedulesPerTick);
      const endedAt = new Date();

      this.lastSuccessAt = endedAt;
      this.lastError = '';
      this.lastSummary = {
        startedAt: startedAt.toISOString(),
        endedAt: endedAt.toISOString(),
        dueSchedules: result.dueSchedules,
        processed: result.processed,
        failed: result.failed,
      };

      if (source === 'startup' || result.dueSchedules > 0 || result.failed > 0) {
        this.logger.log(
          `Sync worker tick (${source}) -> due=${result.dueSchedules}, processed=${result.processed}, failed=${result.failed}`,
        );
      }
    } catch (error) {
      this.lastError = error instanceof Error ? error.message : 'Worker tick failed';
      this.logger.error(`Sync worker tick failed: ${this.lastError}`);
    } finally {
      this.tickInProgress = false;
    }
  }
}
