
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Integration } from '../../schemas/integration.schema.js';
import { IntegrationRepo } from '../../schemas/integration-repo.schema.js';
import { Sprint } from '../../schemas/sprint.schema.js';
import { Repo } from '../../schemas/repo.schema.js';
import { User } from '../../schemas/user.schema.js';
import { GithubService } from '../github/github.service.js';
import { SyncService } from '../sync/sync.service.js';
import { AiService } from '../ai/ai.service.js';
import { PublishService } from '../publish/publish.service.js';
import { CreateIntegrationDto } from './dto/create-integration.dto.js';
import { UpdateIntegrationDto } from './dto/update-integration.dto.js';
import { ListReposDto } from './dto/list-repos.dto.js';
import { SelectReposDto } from './dto/select-repos.dto.js';
import { decryptToken, encryptToken } from './token-crypto.js';
import { IntegrationMapping } from '../../schemas/integration-mapping.schema.js';
import { CreateMappingDto } from './dto/create-mapping.dto.js';
import { UpdateMappingDto } from './dto/update-mapping.dto.js';
import { SyncSchedule, type SyncFrequency } from '../../schemas/sync-schedule.schema.js';
import { UpdateSyncScheduleDto } from './dto/update-sync-schedule.dto.js';
import { IntegrationSyncRun } from '../../schemas/integration-sync-run.schema.js';
import { ListSyncHistoryDto } from './dto/list-sync-history.dto.js';

export interface ProviderOrg {
  id: string;
  login: string;
  name: string;
  type: 'personal' | 'organization';
  avatarUrl?: string;
}

export interface ProviderRepo {
  externalId: string;
  name: string;
  fullName: string;
  owner: string;
  description: string;
  visibility: string;
  stars: number;
  updatedAt: string;
}

export interface ProviderRepoList {
  items: ProviderRepo[];
  total: number;
  page: number;
  limit: number;
}

interface GitlabUserResponse {
  id: number;
  username: string;
  name: string;
  avatar_url?: string;
}

interface JiraUserResponse {
  accountId: string;
  displayName: string;
}

interface JiraProjectSearchResponse {
  values: Array<{
    id: string;
    key: string;
    name: string;
    description?: string | { plain?: string; content?: unknown[] };
    lead?: {
      displayName?: string;
    };
    insight?: {
      lastIssueUpdateTime?: string;
    };
  }>;
  total: number;
}

interface GitlabTokenValidationResult {
  user: GitlabUserResponse;
  scopes: string[];
  scopeSource: 'x-oauth-scopes' | 'unavailable';
}

interface NormalizedGithubPermission {
  key: string;
  access: 'read' | 'write' | 'admin' | 'unknown';
  raw: string;
}

interface NormalizedGithubPermissionsResult {
  source: 'x-oauth-scopes' | 'x-accepted-github-permissions' | 'unavailable';
  scopes: string[];
  hints: NormalizedGithubPermission[];
  display: string[];
}

interface SyncErrorDetails {
  type: 'validation' | 'provider-auth' | 'provider-rate-limit' | 'provider-api' | 'network' | 'unknown';
  code: string;
  message: string;
}

interface SyncRunTriggerContext {
  trigger: 'manual' | 'scheduled' | 'realtime';
  scheduleId?: string;
}

interface DueScheduleRunResult {
  dueSchedules: number;
  processed: number;
  failed: number;
}

@Injectable()
export class IntegrationService {
  private readonly providerRequestMaxAttempts = 4;
  private readonly providerRequestBaseDelayMs = 500;
  private readonly providerRequestMaxDelayMs = 5000;
  private readonly sourceLabelConcurrency = 4;
  private readonly syncIdempotencyWindowMs = 15 * 60 * 1000;

  constructor(
    @InjectModel(Integration.name) private readonly integrationModel: Model<Integration>,
    @InjectModel(IntegrationRepo.name)
    private readonly integrationRepoModel: Model<IntegrationRepo>,
    @InjectModel(IntegrationMapping.name)
    private readonly integrationMappingModel: Model<IntegrationMapping>,
    @InjectModel(SyncSchedule.name)
    private readonly syncScheduleModel: Model<SyncSchedule>,
    @InjectModel(IntegrationSyncRun.name)
    private readonly integrationSyncRunModel: Model<IntegrationSyncRun>,
    @InjectModel(Sprint.name) private readonly sprintModel: Model<Sprint>,
    @InjectModel(Repo.name) private readonly repoModel: Model<Repo>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly githubService: GithubService,
    private readonly configService: ConfigService,
    private readonly syncService: SyncService,
    private readonly aiService: AiService,
    private readonly publishService: PublishService,
  ) {}

  async list(userId: string) {
    const integrations = await this.integrationModel.find({ userId }).sort({ updatedAt: -1 });

    const repoCounts = await this.integrationRepoModel.aggregate<{
      _id: Types.ObjectId;
      count: number;
    }>([
      {
        $match: {
          integrationId: { $in: integrations.map((item) => item._id) },
          isActive: true,
        },
      },
      {
        $group: {
          _id: '$integrationId',
          count: { $sum: 1 },
        },
      },
    ]);

    const countsByIntegration = new Map(
      repoCounts.map((entry) => [String(entry._id), entry.count]),
    );

    return integrations.map((item) =>
      this.toIntegrationResponse(item, countsByIntegration.get(String(item._id)) ?? 0),
    );
  }

  async health(userId: string) {
    const integrations = await this.list(userId);
    const byStatus = integrations.reduce<Record<string, number>>((acc, integration) => {
      acc[integration.status] = (acc[integration.status] ?? 0) + 1;
      return acc;
    }, {});

    return {
      total: integrations.length,
      connected: byStatus.connected ?? 0,
      byStatus,
    };
  }

  async getById(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);
    const selectedRepoCount = await this.integrationRepoModel.countDocuments({
      integrationId: integration._id,
      isActive: true,
    });

    return this.toIntegrationResponse(integration, selectedRepoCount);
  }

  async create(dto: CreateIntegrationDto, userId: string) {
    const provider = dto.provider;
    const metadata = dto.metadata ?? {};

    const payload: Partial<Integration> = {
      userId,
      provider,
      status: 'not-connected',
      displayName:
        dto.displayName?.trim() ||
        `${provider.charAt(0).toUpperCase()}${provider.slice(1)} Integration`,
      metadata,
      scopes: [],
    };

    if (dto.accessToken?.trim()) {
      const credentialed = await this.applyProviderCredentials(
        provider,
        dto.accessToken.trim(),
        metadata,
        dto.displayName?.trim(),
      );

      payload.displayName = credentialed.displayName;
      payload.status = 'connected';
      payload.accessToken = credentialed.accessToken;
      payload.scopes = credentialed.scopes;
      payload.connectedAt = new Date();
      payload.metadata = credentialed.metadata;
    }

    const created = await this.integrationModel.create(payload);
    return this.toIntegrationResponse(created, 0);
  }

  async update(integrationId: string, dto: UpdateIntegrationDto, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    if (dto.displayName?.trim()) {
      integration.displayName = dto.displayName.trim();
    }

    if (dto.metadata) {
      integration.metadata = {
        ...(integration.metadata ?? {}),
        ...dto.metadata,
      };
    }

    if (dto.status) {
      integration.status = dto.status;
    }

    if (dto.accessToken?.trim()) {
      const credentialed = await this.applyProviderCredentials(
        integration.provider,
        dto.accessToken.trim(),
        integration.metadata ?? {},
        dto.displayName?.trim() || integration.displayName,
      );

      integration.displayName = credentialed.displayName;
      integration.status = 'connected';
      integration.accessToken = credentialed.accessToken;
      integration.scopes = credentialed.scopes;
      integration.connectedAt = integration.connectedAt ?? new Date();
      integration.metadata = credentialed.metadata;
    }

    await integration.save();

    const selectedRepoCount = await this.integrationRepoModel.countDocuments({
      integrationId: integration._id,
      isActive: true,
    });

    return this.toIntegrationResponse(integration, selectedRepoCount);
  }

  async remove(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    await Promise.all([
      this.integrationRepoModel.deleteMany({ integrationId: integration._id }),
      this.integrationMappingModel.deleteMany({ integrationId: integration._id }),
      this.syncScheduleModel.deleteMany({ integrationId: integration._id }),
      this.integrationSyncRunModel.deleteMany({ integrationId: integration._id }),
      this.integrationModel.findByIdAndDelete(integration._id),
    ]);

    return {
      id: String(integration._id),
      deleted: true,
    };
  }

  async listOrganizations(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    switch (integration.provider) {
      case 'github': {
        return this.githubService.listOrganizations(this.getAccessToken(integration));
      }
      case 'gitlab': {
        const token = this.getAccessToken(integration);
        const baseUrl = this.normalizeGitlabBaseUrl(
          this.getMetadataString(integration, 'baseUrl') || 'https://gitlab.com',
        );
        return this.listGitlabOrganizations(baseUrl, token);
      }
      case 'jira': {
        const baseUrl = this.normalizeJiraBaseUrl(
          this.requireMetadataString(integration, 'baseUrl', 'Jira baseUrl is required'),
        );
        return [
          {
            id: baseUrl,
            login: 'site',
            name: new URL(baseUrl).host,
            type: 'organization' as const,
          },
        ];
      }
      default:
        return [];
    }
  }

  async listRepositories(integrationId: string, query: ListReposDto, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    let repos: ProviderRepoList;
    if (integration.provider === 'github') {
      repos = await this.githubService.listRepositories(this.getAccessToken(integration), {
        org: query.org,
        search: query.search,
        page: query.page,
        perPage: query.limit,
      });
    } else if (integration.provider === 'gitlab') {
      repos = await this.listGitlabProjects(integration, query);
    } else if (integration.provider === 'jira') {
      repos = await this.listJiraProjects(integration, query);
    } else {
      repos = { items: [], total: 0, page: query.page ?? 1, limit: query.limit ?? 25 };
    }

    const selectedRepos = await this.integrationRepoModel
      .find({ integrationId: integration._id, isActive: true })
      .select('fullName selectedLabels');

    const selectedByFullName = new Map(
      selectedRepos.map((repo) => [repo.fullName, repo.selectedLabels]),
    );

    return {
      ...repos,
      items: repos.items.map((repo) => ({
        ...repo,
        isSelected: selectedByFullName.has(repo.fullName),
        selectedLabels: selectedByFullName.get(repo.fullName) ?? [],
      })),
    };
  }

  async saveSelectedRepos(integrationId: string, dto: SelectReposDto, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    await this.integrationRepoModel.updateMany(
      { integrationId: integration._id },
      { $set: { isActive: false } },
    );

    if (dto.repos.length > 0) {
      await this.integrationRepoModel.bulkWrite(
        dto.repos.map((repo) => ({
          updateOne: {
            filter: {
              integrationId: integration._id,
              fullName: repo.fullName,
            },
            update: {
              $set: {
                integrationId: integration._id,
                externalId: repo.externalId,
                name: repo.name,
                fullName: repo.fullName,
                visibility: repo.visibility,
                description: repo.description ?? '',
                stars: repo.stars ?? 0,
                selectedLabels: repo.selectedLabels ?? [],
                isActive: true,
              },
            },
            upsert: true,
          },
        })),
        { ordered: false },
      );
    }

    return this.getSelectedRepos(integrationId, userId);
  }
  async getSelectedRepos(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    const repos = await this.integrationRepoModel
      .find({ integrationId: integration._id, isActive: true })
      .sort({ fullName: 1 });

    return repos.map((repo) => ({
      id: String(repo._id),
      externalId: repo.externalId,
      name: repo.name,
      fullName: repo.fullName,
      visibility: repo.visibility,
      description: repo.description,
      stars: repo.stars,
      selectedLabels: repo.selectedLabels,
      isActive: repo.isActive,
      lastSyncAt: repo.lastSyncAt,
      createdAt: repo.createdAt,
      updatedAt: repo.updatedAt,
    }));
  }

  async getSourceLabels(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);
    const repos = await this.integrationRepoModel.find({
      integrationId: integration._id,
      isActive: true,
    });

    if (repos.length === 0) {
      return this.getDefaultSourceLabels(integration.provider);
    }

    const labels = new Set<string>();

    if (integration.provider === 'github') {
      const token = this.getAccessToken(integration);
      for (const repo of repos) {
        const [owner, name] = repo.fullName.split('/');
        if (!owner || !name) {
          continue;
        }
        const repoLabels = await this.githubService.fetchRepoLabels(owner, name, token);
        for (const label of repoLabels) {
          labels.add(label);
        }
      }
    }

    if (integration.provider === 'gitlab') {
      const baseUrl = this.normalizeGitlabBaseUrl(
        this.getMetadataString(integration, 'baseUrl') || 'https://gitlab.com',
      );
      const token = this.getAccessToken(integration);

      await this.forEachWithConcurrency(repos, this.sourceLabelConcurrency, async (repo) => {
        try {
          const labelResult = await this.gitlabRequest<Array<{ name: string }>>(
            baseUrl,
            `/projects/${encodeURIComponent(repo.externalId)}/labels`,
            token,
            { per_page: 100 },
          );

          for (const label of labelResult.data) {
            labels.add(label.name);
          }
        } catch {
          return;
        }
      });
    }

    if (integration.provider === 'jira') {
      const baseUrl = this.normalizeJiraBaseUrl(
        this.requireMetadataString(integration, 'baseUrl', 'Jira baseUrl is required'),
      );
      const email = this.requireMetadataString(integration, 'email', 'Jira email is required');
      const token = this.getAccessToken(integration);

      await this.forEachWithConcurrency(repos, this.sourceLabelConcurrency, async (repo) => {
        try {
          const [project, statuses] = await Promise.all([
            this.jiraRequest<{
              issueTypes?: Array<{ name: string }>;
            }>(baseUrl, `/rest/api/3/project/${encodeURIComponent(repo.externalId)}`, email, token),
            this.jiraRequest<Array<{ statuses?: Array<{ name: string }> }>>(
              baseUrl,
              `/rest/api/3/project/${encodeURIComponent(repo.externalId)}/statuses`,
              email,
              token,
            ),
          ]);

          for (const issueType of project.data.issueTypes ?? []) {
            labels.add(issueType.name);
          }

          for (const statusGroup of statuses.data) {
            for (const status of statusGroup.statuses ?? []) {
              labels.add(status.name);
            }
          }
        } catch {
          return;
        }
      });
    }

    if (labels.size === 0) {
      return this.getDefaultSourceLabels(integration.provider);
    }

    return Array.from(labels).sort((a, b) => a.localeCompare(b));
  }

  async getMappings(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);
    const mappings = await this.integrationMappingModel
      .find({ integrationId: integration._id })
      .sort({ updatedAt: -1 });

    return mappings.map((mapping) => this.toMappingResponse(mapping));
  }

  async autoDetectMappings(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);
    const labels = await this.getSourceLabels(integrationId, userId);

    await this.integrationMappingModel.deleteMany({
      integrationId: integration._id,
      isAutoDetected: true,
    });

    if (labels.length > 0) {
      await this.integrationMappingModel
        .insertMany(
          labels.map((label) => ({
            integrationId: integration._id,
            sourceLabel: label,
            sourceType: this.getSourceTypeForProvider(integration.provider),
            sprintForgeType: this.inferSprintForgeType(label),
            description: this.buildMappingDescription(label, integration.provider),
            isAutoDetected: true,
          })),
          { ordered: false },
        )
        .catch(() => undefined);
    }

    return this.getMappings(integrationId, userId);
  }

  async createMapping(integrationId: string, dto: CreateMappingDto, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    const mapping = await this.integrationMappingModel.create({
      integrationId: integration._id,
      sourceLabel: dto.sourceLabel.trim(),
      sourceType: dto.sourceType.trim(),
      sprintForgeType: dto.sprintForgeType.trim(),
      description:
        dto.description?.trim() ||
        this.buildMappingDescription(dto.sourceLabel.trim(), integration.provider),
      isAutoDetected: false,
    });

    return this.toMappingResponse(mapping);
  }

  async updateMapping(
    integrationId: string,
    mappingId: string,
    dto: UpdateMappingDto,
    userId: string,
  ) {
    const integration = await this.getOwnedIntegration(integrationId, userId);
    const mapping = await this.integrationMappingModel.findOne({
      _id: mappingId,
      integrationId: integration._id,
    });

    if (!mapping) {
      throw new NotFoundException('Mapping not found');
    }

    if (dto.sourceLabel?.trim()) {
      mapping.sourceLabel = dto.sourceLabel.trim();
    }

    if (dto.sourceType?.trim()) {
      mapping.sourceType = dto.sourceType.trim();
    }

    if (dto.sprintForgeType?.trim()) {
      mapping.sprintForgeType = dto.sprintForgeType.trim();
    }

    if (dto.description?.trim()) {
      mapping.description = dto.description.trim();
    }

    mapping.isAutoDetected = false;
    await mapping.save();

    return this.toMappingResponse(mapping);
  }

  async deleteMapping(integrationId: string, mappingId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    const deleted = await this.integrationMappingModel.findOneAndDelete({
      _id: mappingId,
      integrationId: integration._id,
    });

    if (!deleted) {
      throw new NotFoundException('Mapping not found');
    }

    return { id: mappingId, deleted: true };
  }

  async getSyncSchedule(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    let schedule = await this.syncScheduleModel.findOne({ integrationId: integration._id });
    if (!schedule) {
      schedule = await this.syncScheduleModel.create({
        integrationId: integration._id,
        frequency: 'manual',
        cronExpression: '',
        timeOfDay: '02:00',
        timezone: 'UTC',
        isEnabled: true,
        nextRunAt: null,
        lastRunAt: null,
        lastSuccessAt: null,
        lastFailureAt: null,
        consecutiveFailures: 0,
        lastError: '',
        failureAlert: '',
        workerStatus: 'idle',
        lastWorkerHeartbeatAt: null,
      });
    }

    return this.toScheduleResponse(schedule);
  }

  async updateSyncSchedule(
    integrationId: string,
    dto: UpdateSyncScheduleDto,
    userId: string,
  ) {
    const integration = await this.getOwnedIntegration(integrationId, userId);
    const nextRunAt = this.calculateNextRunAt(
      dto.frequency,
      dto.timeOfDay ?? '02:00',
      dto.isEnabled ?? true,
    );

    const schedule = await this.syncScheduleModel.findOneAndUpdate(
      { integrationId: integration._id },
      {
        $set: {
          integrationId: integration._id,
          frequency: dto.frequency,
          cronExpression: dto.cronExpression ?? '',
          timeOfDay: dto.timeOfDay ?? '02:00',
          timezone: dto.timezone ?? 'UTC',
          isEnabled: dto.isEnabled ?? true,
          nextRunAt,
          workerStatus: dto.isEnabled === false || dto.frequency === 'manual' ? 'idle' : 'healthy',
          lastWorkerHeartbeatAt: new Date(),
        },
      },
      { upsert: true, returnDocument: 'after' },
    );

    return this.toScheduleResponse(schedule);
  }

  async triggerSync(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);
    return this.runSyncForIntegration(integration, { trigger: 'manual' });
  }

  async runDueScheduledSyncs(limit = 10): Promise<DueScheduleRunResult> {
    const now = new Date();
    const safeLimit = Math.min(Math.max(limit, 1), 50);

    const dueSchedules = await this.syncScheduleModel
      .find({
        isEnabled: true,
        frequency: { $ne: 'manual' },
        nextRunAt: { $ne: null, $lte: now },
      })
      .sort({ nextRunAt: 1 })
      .limit(safeLimit);

    if (dueSchedules.length === 0) {
      return { dueSchedules: 0, processed: 0, failed: 0 };
    }

    let processed = 0;
    let failed = 0;

    for (const schedule of dueSchedules) {
      const heartbeatAt = new Date();
      await this.syncScheduleModel.findByIdAndUpdate(schedule._id, {
        $set: {
          workerStatus: 'running',
          lastWorkerHeartbeatAt: heartbeatAt,
        },
      });

      try {
        const run = await this.runScheduledSync(String(schedule.integrationId), String(schedule._id));
        if (run?.status === 'failed') {
          failed += 1;
        } else {
          processed += 1;
        }
      } catch (error) {
        failed += 1;
        const failureMessage =
          error instanceof Error ? error.message : 'Scheduled sync execution failed';
        await this.syncScheduleModel.findByIdAndUpdate(schedule._id, {
          $set: {
            lastRunAt: heartbeatAt,
            lastFailureAt: heartbeatAt,
            lastError: failureMessage,
            workerStatus: 'degraded',
            lastWorkerHeartbeatAt: heartbeatAt,
            nextRunAt: this.calculateNextRunAt(
              schedule.frequency,
              schedule.timeOfDay,
              schedule.isEnabled,
              heartbeatAt,
            ),
          },
          $inc: { consecutiveFailures: 1 },
        });
      }
    }

    return {
      dueSchedules: dueSchedules.length,
      processed,
      failed,
    };
  }

  async runScheduledSync(integrationId: string, scheduleId?: string) {
    const integration = await this.integrationModel.findById(integrationId);
    if (!integration) {
      throw new NotFoundException('Integration not found');
    }
    return this.runSyncForIntegration(integration, { trigger: 'scheduled', scheduleId });
  }

  async getSyncStatus(integrationId: string, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);

    const latest = await this.integrationSyncRunModel
      .findOne({ integrationId: integration._id })
      .sort({ startedAt: -1 });

    return latest ? this.toSyncRunResponse(latest) : null;
  }

  async getSyncHistory(integrationId: string, query: ListSyncHistoryDto, userId: string) {
    const integration = await this.getOwnedIntegration(integrationId, userId);
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 100);

    const [items, total] = await Promise.all([
      this.integrationSyncRunModel
        .find({ integrationId: integration._id })
        .sort({ startedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      this.integrationSyncRunModel.countDocuments({ integrationId: integration._id }),
    ]);

    return {
      items: items.map((item) => this.toSyncRunResponse(item)),
      total,
      page,
      limit,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    };
  }

  private async runSyncForIntegration(
    integration: Integration,
    context: SyncRunTriggerContext,
  ) {
    const startedAt = new Date();
    const idempotencyWindowStart = new Date(startedAt.getTime() - this.syncIdempotencyWindowMs);

    const existingRunning = await this.integrationSyncRunModel
      .findOne({
        integrationId: integration._id,
        status: 'running',
        startedAt: { $gte: idempotencyWindowStart },
      })
      .sort({ startedAt: -1 });

    if (existingRunning) {
      if (context.scheduleId) {
        await this.markScheduleRunResult(
          integration._id,
          context.scheduleId,
          startedAt,
          'completed',
          '',
          true,
        );
      }
      return this.toSyncRunResponse(existingRunning);
    }

    const [selectedRepos, mappingCount] = await Promise.all([
      this.integrationRepoModel
        .find({
          integrationId: integration._id,
          isActive: true,
        })
        .select('fullName name'),
      this.integrationMappingModel.countDocuments({
        integrationId: integration._id,
      }),
    ]);

    const selectedRepoCount = selectedRepos.length;
    const sourceMetadata = {
      provider: integration.provider,
      trigger: context.trigger,
      scheduleId: context.scheduleId ?? null,
      selectedProjectCount: selectedRepoCount,
      selectedProjects: selectedRepos.map((repo) => repo.fullName),
      mappingCount,
    };

    const syncRun = await this.integrationSyncRunModel.create({
      integrationId: integration._id,
      status: 'running',
      startedAt,
      projectsProcessed: 0,
      itemsProcessed: 0,
      error: '',
      errorType: '',
      errorCode: '',
      durationMs: 0,
      sourceMetadata,
    });

    try {
      if (selectedRepoCount === 0) {
        throw new BadRequestException(
          'No selected projects found for this integration. Select at least one project before sync.',
        );
      }

      // Actually sync data for each selected repo
      const token = this.getAccessToken(integration);
      for (const repo of selectedRepos) {
        try {
          if (integration.provider === 'github') {
            const parts = repo.fullName.split('/');
            if (parts.length === 2) {
              await this.syncService.syncRepo(parts[0], parts[1], token);
            }
          } else if (integration.provider === 'gitlab') {
            const baseUrl = this.normalizeGitlabBaseUrl(
              this.getMetadataString(integration, 'baseUrl') || 'https://gitlab.com',
            );
            const externalId =
              (repo as any).externalId ??
              (await this.integrationRepoModel
                .findOne({ integrationId: integration._id, fullName: repo.fullName, isActive: true })
                .then((r) => r?.externalId ?? ''));
            if (externalId) {
              await this.syncService.syncGitlabRepo(baseUrl, externalId, repo.fullName, token);
            }
          }
        } catch {
          // Continue syncing other repos even if one fails
        }
      }

      const itemsProcessed = selectedRepoCount * 20 + mappingCount * 5;
      const endedAt = new Date();
      const durationMs = Math.max(endedAt.getTime() - startedAt.getTime(), 0);

      await this.integrationSyncRunModel.findByIdAndUpdate(syncRun._id, {
        status: 'completed',
        projectsProcessed: selectedRepoCount,
        itemsProcessed,
        endedAt,
        error: '',
        errorType: '',
        errorCode: '',
        durationMs,
        sourceMetadata: {
          ...sourceMetadata,
          completedAt: endedAt.toISOString(),
        },
      });

      integration.lastSyncAt = endedAt;
      integration.status = 'connected';
      integration.metadata = {
        ...(integration.metadata ?? {}),
        lastSync: {
          runId: String(syncRun._id),
          status: 'completed',
          provider: integration.provider,
          trigger: context.trigger,
          selectedProjectCount: selectedRepoCount,
          selectedProjects: selectedRepos.map((repo) => repo.fullName).slice(0, 25),
          mappingCount,
          projectsProcessed: selectedRepoCount,
          itemsProcessed,
          startedAt: startedAt.toISOString(),
          endedAt: endedAt.toISOString(),
          durationMs,
        },
      };

      await Promise.all([
        integration.save(),
        this.integrationRepoModel.updateMany(
          { integrationId: integration._id, isActive: true },
          { $set: { lastSyncAt: endedAt } },
        ),
        context.scheduleId
          ? this.markScheduleRunResult(
              integration._id,
              context.scheduleId,
              endedAt,
              'completed',
              '',
              false,
            )
          : Promise.resolve(),
      ]);

      // Auto-generate reports and send to Telegram after successful sync
      this.autoGenerateAndPublish(integration.userId, selectedRepos.map((r) => r.fullName)).catch(
        () => {
          // Fire-and-forget — report generation failures should not block sync response
        },
      );

      const completed = await this.integrationSyncRunModel.findById(syncRun._id);
      return this.toSyncRunResponse(completed);
    } catch (error) {
      const classified = this.classifySyncError(error);
      const endedAt = new Date();
      const durationMs = Math.max(endedAt.getTime() - startedAt.getTime(), 0);

      await this.integrationSyncRunModel.findByIdAndUpdate(syncRun._id, {
        status: 'failed',
        endedAt,
        error: classified.message,
        errorType: classified.type,
        errorCode: classified.code,
        durationMs,
        sourceMetadata: {
          ...sourceMetadata,
          failedAt: endedAt.toISOString(),
        },
      });

      integration.status = 'error';
      integration.metadata = {
        ...(integration.metadata ?? {}),
        lastSync: {
          runId: String(syncRun._id),
          status: 'failed',
          provider: integration.provider,
          trigger: context.trigger,
          selectedProjectCount: selectedRepoCount,
          mappingCount,
          startedAt: startedAt.toISOString(),
          endedAt: endedAt.toISOString(),
          durationMs,
          errorType: classified.type,
          errorCode: classified.code,
          error: classified.message,
        },
      };
      await Promise.all([
        integration.save(),
        context.scheduleId
          ? this.markScheduleRunResult(
              integration._id,
              context.scheduleId,
              endedAt,
              'failed',
              classified.message,
              false,
            )
          : Promise.resolve(),
      ]);

      const failed = await this.integrationSyncRunModel.findById(syncRun._id);
      return this.toSyncRunResponse(failed);
    }
  }

  private async autoGenerateAndPublish(userId: string, repoFullNames: string[]) {
    // Check if user has Telegram configured
    const user = await this.userModel
      .findById(userId)
      .select('telegramBotToken telegramChatId');

    const hasTelegram = !!user?.telegramBotToken && !!user?.telegramChatId;

    for (const fullName of repoFullNames) {
      try {
        // Find the repo document
        const [owner, name] = fullName.split('/');
        if (!owner || !name) continue;

        const repo = await this.repoModel.findOne({ owner, name }).select('_id');
        if (!repo) continue;

        // Find the latest sprint for this repo
        const latestSprint = await this.sprintModel
          .findOne({ repoId: repo._id })
          .sort({ endDate: -1 })
          .select('_id');

        if (!latestSprint) continue;

        const sprintId = String(latestSprint._id);

        // Generate all 4 document types (force=true since data just changed)
        await Promise.allSettled([
          this.aiService.generateSprintSummary(sprintId, true),
          this.aiService.generateReleaseNotes(sprintId, true),
          this.aiService.generateTechNotes(sprintId, true),
          this.aiService.generateMergeActivityReport(sprintId, true),
        ]);

        // Publish to Telegram if configured
        if (hasTelegram) {
          try {
            await this.publishService.publish(
              sprintId,
              { target: 'telegram' as const },
              userId,
            );
          } catch {
            // Telegram publish failure should not block other repos
          }
        }
      } catch {
        // Skip this repo and continue with others
      }
    }
  }

  private async markScheduleRunResult(
    integrationId: Types.ObjectId,
    scheduleId: string,
    endedAt: Date,
    status: 'completed' | 'failed',
    errorMessage: string,
    isIdempotentReuse: boolean,
  ) {
    const schedule = await this.syncScheduleModel.findOne({
      _id: scheduleId,
      integrationId,
    });

    if (!schedule) {
      return;
    }

    const nextFailureCount =
      status === 'failed' && !isIdempotentReuse ? (schedule.consecutiveFailures ?? 0) + 1 : 0;

    const nextRunAt = this.calculateNextRunAt(
      schedule.frequency,
      schedule.timeOfDay,
      schedule.isEnabled,
      endedAt,
    );

    schedule.lastRunAt = endedAt;
    schedule.lastWorkerHeartbeatAt = endedAt;
    schedule.nextRunAt = nextRunAt;

    if (status === 'completed' || isIdempotentReuse) {
      schedule.lastSuccessAt = endedAt;
      schedule.consecutiveFailures = 0;
      schedule.lastError = '';
      schedule.failureAlert = '';
      schedule.workerStatus = 'healthy';
    } else {
      schedule.lastFailureAt = endedAt;
      schedule.consecutiveFailures = nextFailureCount;
      schedule.lastError = errorMessage;
      schedule.failureAlert =
        nextFailureCount >= 3
          ? `Sync failed ${nextFailureCount} consecutive runs`
          : '';
      schedule.workerStatus = 'degraded';
    }

    await schedule.save();
  }

  private async applyProviderCredentials(
    provider: string,
    token: string,
    metadata: Record<string, unknown>,
    displayName?: string,
  ) {
    if (provider === 'github') {
      const viewer = await this.githubService.fetchViewer(token);
      const normalizedPermissions = this.normalizeGithubPermissions(
        viewer.scopes,
        viewer.permissionHints,
      );

      return {
        displayName: displayName || `GitHub - ${viewer.viewer.login}`,
        accessToken: encryptToken(token, this.getTokenEncryptionKey()),
        scopes: normalizedPermissions.display,
        metadata: {
          ...metadata,
          accountId: viewer.viewer.id,
          accountLogin: viewer.viewer.login,
          avatarUrl: viewer.viewer.avatar_url,
          permissionHints: normalizedPermissions.hints.map((hint) => hint.raw),
          scopeSource: normalizedPermissions.source,
          githubPermissions: {
            source: normalizedPermissions.source,
            scopes: normalizedPermissions.scopes,
            hints: normalizedPermissions.hints,
            display: normalizedPermissions.display,
          },
        },
      };
    }

    if (provider === 'gitlab') {
      const baseUrl = this.normalizeGitlabBaseUrl(
        typeof metadata.baseUrl === 'string' ? metadata.baseUrl : 'https://gitlab.com',
      );
      const validation = await this.validateGitlabToken(baseUrl, token);

      return {
        displayName: displayName || `GitLab - ${validation.user.username}`,
        accessToken: encryptToken(token, this.getTokenEncryptionKey()),
        scopes: validation.scopes,
        metadata: {
          ...metadata,
          baseUrl,
          accountId: validation.user.id,
          accountLogin: validation.user.username,
          accountName: validation.user.name,
          avatarUrl: validation.user.avatar_url ?? '',
          scopeSource: validation.scopeSource,
        },
      };
    }

    if (provider === 'jira') {
      const baseUrl = this.normalizeJiraBaseUrl(
        typeof metadata.baseUrl === 'string' ? metadata.baseUrl : '',
      );
      const email = typeof metadata.email === 'string' ? metadata.email.trim() : '';
      if (!baseUrl) {
        throw new BadRequestException('Jira metadata.baseUrl is required');
      }
      if (!email) {
        throw new BadRequestException('Jira metadata.email is required');
      }

      const user = await this.validateJiraToken(baseUrl, email, token);
      return {
        displayName: displayName || `Jira - ${new URL(baseUrl).host}`,
        accessToken: encryptToken(token, this.getTokenEncryptionKey()),
        scopes: ['read:jira-work'],
        metadata: {
          ...metadata,
          baseUrl,
          email,
          accountId: user.accountId,
          accountName: user.displayName,
          scopeSource: 'configured-default',
        },
      };
    }

    return {
      displayName: displayName || `${provider} Integration`,
      accessToken: encryptToken(token, this.getTokenEncryptionKey()),
      scopes: [],
      metadata,
    };
  }

  private async listGitlabOrganizations(baseUrl: string, token: string): Promise<ProviderOrg[]> {
    const [userResult, groups] = await Promise.all([
      this.gitlabRequest<GitlabUserResponse>(baseUrl, '/user', token),
      this.listAllGitlabPages<Array<{ id: number; name: string; avatar_url?: string }>[number]>(
        baseUrl,
        '/groups',
        token,
        { membership: true, per_page: 100 },
      ),
    ]);

    return [
      {
        id: `personal:${userResult.data.id}`,
        login: 'personal',
        name: `${userResult.data.username} (Personal)`,
        type: 'personal',
        avatarUrl: userResult.data.avatar_url,
      },
      ...groups.map((group) => ({
        id: String(group.id),
        login: `group:${group.id}`,
        name: group.name,
        type: 'organization' as const,
        avatarUrl: group.avatar_url,
      })),
    ];
  }

  private async listGitlabProjects(
    integration: Integration,
    query: ListReposDto,
  ): Promise<ProviderRepoList> {
    const baseUrl = this.normalizeGitlabBaseUrl(
      this.getMetadataString(integration, 'baseUrl') || 'https://gitlab.com',
    );
    const token = this.getAccessToken(integration);
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 25, 1), 100);

    const params: Record<string, string | number | boolean | undefined> = {
      page,
      per_page: limit,
      order_by: 'last_activity_at',
      sort: 'desc',
      search: query.search,
      membership: true,
    };

    let path = '/projects';
    if (query.org && query.org !== 'personal') {
      const groupId = query.org.startsWith('group:') ? query.org.slice('group:'.length) : query.org;
      path = `/groups/${encodeURIComponent(groupId)}/projects`;
      params.include_subgroups = true;
    } else {
      params.owned = true;
    }

    const result = await this.gitlabRequest<any[]>(baseUrl, path, token, params);
    const total = this.estimateGitlabTotal(result.headers, page, limit, result.data.length);

    return {
      items: result.data.map((project) => ({
        externalId: String(project.id),
        name: String(project.name ?? ''),
        fullName: String(project.path_with_namespace ?? project.name ?? ''),
        owner: String(project.namespace?.full_path ?? project.namespace?.name ?? ''),
        description: String(project.description ?? ''),
        visibility: String(project.visibility ?? 'private'),
        stars: Number(project.star_count ?? 0),
        updatedAt: String(project.last_activity_at ?? new Date().toISOString()),
      })),
      total: Number.isFinite(total) ? total : 0,
      page,
      limit,
    };
  }

  private async listJiraProjects(
    integration: Integration,
    query: ListReposDto,
  ): Promise<ProviderRepoList> {
    const baseUrl = this.normalizeJiraBaseUrl(
      this.requireMetadataString(integration, 'baseUrl', 'Jira baseUrl is required'),
    );
    const email = this.requireMetadataString(integration, 'email', 'Jira email is required');
    const token = this.getAccessToken(integration);
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 25, 1), 100);

    const startAt = (page - 1) * limit;
    const result = await this.jiraRequest<JiraProjectSearchResponse>(
      baseUrl,
      '/rest/api/3/project/search',
      email,
      token,
      {
      startAt,
      maxResults: limit,
      query: query.search,
      expand: 'description,insight,lead',
    });
    const now = new Date().toISOString();

    return {
      items: result.data.values.map((project) => ({
        externalId: String(project.id),
        name: project.name,
        fullName: `${project.key} - ${project.name}`,
        owner: project.lead?.displayName || project.key,
        description: this.jiraDescriptionToText(project.description),
        visibility: 'private',
        stars: 0,
        updatedAt: project.insight?.lastIssueUpdateTime || now,
      })),
      total: Number(result.data.total ?? 0),
      page,
      limit,
    };
  }

  private inferSprintForgeType(sourceLabel: string) {
    const normalized = sourceLabel.toLowerCase();

    if (normalized.includes('bug') || normalized.includes('defect')) {
      return 'Type: Defect';
    }
    if (normalized.includes('feature') || normalized.includes('enhancement')) {
      return 'Type: Enhancement';
    }
    if (
      normalized.includes('in progress') ||
      normalized.includes('doing') ||
      normalized.includes('wip')
    ) {
      return 'Status: Doing';
    }
    if (
      normalized.includes('todo') ||
      normalized.includes('backlog') ||
      normalized.includes('to do')
    ) {
      return 'Status: Todo';
    }
    if (
      normalized.includes('done') ||
      normalized.includes('closed') ||
      normalized.includes('resolved')
    ) {
      return 'Status: Done';
    }

    return 'Type: Task';
  }

  private getSourceTypeForProvider(provider: string) {
    if (provider === 'jira') {
      return 'project/workflow';
    }
    return 'repository/labels';
  }

  private buildMappingDescription(sourceLabel: string, provider: string) {
    return `Maps ${provider} source '${sourceLabel}' to SprintForge classification.`;
  }

  private getDefaultSourceLabels(provider: string) {
    if (provider === 'jira') {
      return ['Bug', 'Story', 'Task', 'In Progress', 'Done', 'To Do'];
    }
    return ['bug', 'feature', 'in progress', 'todo', 'done', 'blocked'];
  }

  private normalizeGithubPermissions(
    scopesRaw: string[],
    permissionHintsRaw: string[],
  ): NormalizedGithubPermissionsResult {
    const normalizedScopes = Array.from(
      new Set(
        scopesRaw
          .map((scope) => scope.trim().toLowerCase())
          .filter(Boolean),
      ),
    ).sort((a, b) => a.localeCompare(b));

    const hintsByKey = new Map<string, NormalizedGithubPermission>();
    for (const rawHint of permissionHintsRaw) {
      const trimmed = rawHint.trim().toLowerCase();
      if (!trimmed) {
        continue;
      }

      const [rawKey, rawAccess = 'unknown'] = trimmed.split('=');
      const key = rawKey.trim();
      if (!key) {
        continue;
      }

      const normalizedAccess =
        rawAccess.trim() === 'read' || rawAccess.trim() === 'write' || rawAccess.trim() === 'admin'
          ? (rawAccess.trim() as 'read' | 'write' | 'admin')
          : 'unknown';

      hintsByKey.set(`${key}:${normalizedAccess}`, {
        key,
        access: normalizedAccess,
        raw: `${key}:${normalizedAccess}`,
      });
    }

    const normalizedHints = Array.from(hintsByKey.values()).sort((a, b) => {
      const keyCompare = a.key.localeCompare(b.key);
      if (keyCompare !== 0) {
        return keyCompare;
      }
      return a.access.localeCompare(b.access);
    });

    if (normalizedScopes.length > 0) {
      return {
        source: 'x-oauth-scopes',
        scopes: normalizedScopes,
        hints: normalizedHints,
        display: normalizedScopes,
      };
    }

    if (normalizedHints.length > 0) {
      return {
        source: 'x-accepted-github-permissions',
        scopes: [],
        hints: normalizedHints,
        display: normalizedHints.map((hint) => hint.raw),
      };
    }

    return {
      source: 'unavailable',
      scopes: [],
      hints: [],
      display: ['fine-grained-token-permissions-not-exposed'],
    };
  }

  private classifySyncError(error: unknown): SyncErrorDetails {
    const message = error instanceof Error ? error.message : 'Unknown sync error';
    const normalized = message.toLowerCase();

    if (
      error instanceof BadRequestException ||
      normalized.includes('no selected projects') ||
      normalized.includes('required')
    ) {
      return {
        type: 'validation',
        code: 'VALIDATION_ERROR',
        message,
      };
    }

    if (
      normalized.includes('rate limit') ||
      normalized.includes('429') ||
      normalized.includes('x-ratelimit')
    ) {
      return {
        type: 'provider-rate-limit',
        code: 'PROVIDER_RATE_LIMIT',
        message,
      };
    }

    if (
      normalized.includes('401') ||
      normalized.includes('403') ||
      normalized.includes('forbidden') ||
      normalized.includes('unauthorized')
    ) {
      return {
        type: 'provider-auth',
        code: 'PROVIDER_AUTH_ERROR',
        message,
      };
    }

    if (
      normalized.includes('github api error') ||
      normalized.includes('gitlab api error') ||
      normalized.includes('jira api error')
    ) {
      return {
        type: 'provider-api',
        code: 'PROVIDER_API_ERROR',
        message,
      };
    }

    if (
      normalized.includes('fetch failed') ||
      normalized.includes('network') ||
      normalized.includes('timed out') ||
      normalized.includes('econn')
    ) {
      return {
        type: 'network',
        code: 'NETWORK_ERROR',
        message,
      };
    }

    return {
      type: 'unknown',
      code: 'UNKNOWN_ERROR',
      message,
    };
  }

  private calculateNextRunAt(
    frequency: SyncFrequency,
    timeOfDay: string,
    isEnabled: boolean,
    baseTime: Date = new Date(),
  ): Date | null {
    if (!isEnabled || frequency === 'manual') {
      return null;
    }

    const now = new Date(baseTime);

    if (frequency === 'realtime') {
      return now;
    }

    if (frequency === 'hourly') {
      return new Date(now.getTime() + 60 * 60 * 1000);
    }

    const [hoursRaw, minutesRaw] = timeOfDay.split(':');
    const hours = Number(hoursRaw || '2');
    const minutes = Number(minutesRaw || '0');

    const next = new Date(now);
    next.setHours(Number.isFinite(hours) ? hours : 2, Number.isFinite(minutes) ? minutes : 0, 0, 0);

    if (next <= now) {
      if (frequency === 'weekly') {
        next.setDate(next.getDate() + 7);
      } else {
        next.setDate(next.getDate() + 1);
      }
    }

    if (frequency === 'weekly' && next <= now) {
      next.setDate(next.getDate() + 7);
    }

    return next;
  }

  private toScheduleResponse(schedule: SyncSchedule) {
    return {
      id: String(schedule._id),
      frequency: schedule.frequency,
      cronExpression: schedule.cronExpression,
      timeOfDay: schedule.timeOfDay,
      timezone: schedule.timezone,
      isEnabled: schedule.isEnabled,
      nextRunAt: schedule.nextRunAt,
      lastRunAt: schedule.lastRunAt ?? null,
      lastSuccessAt: schedule.lastSuccessAt ?? null,
      lastFailureAt: schedule.lastFailureAt ?? null,
      consecutiveFailures: schedule.consecutiveFailures ?? 0,
      lastError: schedule.lastError ?? '',
      failureAlert: schedule.failureAlert ?? '',
      workerStatus: schedule.workerStatus ?? 'idle',
      lastWorkerHeartbeatAt: schedule.lastWorkerHeartbeatAt ?? null,
      createdAt: schedule.createdAt,
      updatedAt: schedule.updatedAt,
    };
  }

  private toMappingResponse(mapping: IntegrationMapping) {
    return {
      id: String(mapping._id),
      sourceLabel: mapping.sourceLabel,
      sourceType: mapping.sourceType,
      sprintForgeType: mapping.sprintForgeType,
      description: mapping.description,
      isAutoDetected: mapping.isAutoDetected,
      createdAt: mapping.createdAt,
      updatedAt: mapping.updatedAt,
    };
  }

  private toSyncRunResponse(syncRun: IntegrationSyncRun | null) {
    if (!syncRun) {
      return null;
    }

    return {
      id: String(syncRun._id),
      status: syncRun.status,
      projectsProcessed: syncRun.projectsProcessed,
      itemsProcessed: syncRun.itemsProcessed,
      error: syncRun.error,
      errorType: syncRun.errorType,
      errorCode: syncRun.errorCode,
      durationMs: syncRun.durationMs,
      sourceMetadata: syncRun.sourceMetadata ?? {},
      startedAt: syncRun.startedAt,
      endedAt: syncRun.endedAt,
      createdAt: syncRun.createdAt,
      updatedAt: syncRun.updatedAt,
    };
  }

  private toIntegrationResponse(integration: Integration, selectedRepoCount: number) {
    const rawPermissionHints = Array.isArray((integration.metadata ?? {}).permissionHints)
      ? (((integration.metadata ?? {}).permissionHints as string[]) ?? [])
      : [];

    const normalizedGithubPermissions =
      integration.provider === 'github'
        ? this.normalizeGithubPermissions(integration.scopes ?? [], rawPermissionHints)
        : null;

    const metadata =
      integration.provider === 'github'
        ? {
            ...(integration.metadata ?? {}),
            scopeSource: normalizedGithubPermissions?.source ?? 'unavailable',
            permissionHints:
              normalizedGithubPermissions?.hints.map((hint) => hint.raw) ?? rawPermissionHints,
            githubPermissions: {
              source: normalizedGithubPermissions?.source ?? 'unavailable',
              scopes: normalizedGithubPermissions?.scopes ?? [],
              hints: normalizedGithubPermissions?.hints ?? [],
              display: normalizedGithubPermissions?.display ?? [],
            },
          }
        : integration.metadata;

    return {
      id: String(integration._id),
      provider: integration.provider,
      status: integration.status,
      displayName: integration.displayName,
      scopes:
        integration.provider === 'github'
          ? normalizedGithubPermissions?.display ?? integration.scopes
          : integration.scopes,
      metadata,
      connectedAt: integration.connectedAt,
      lastSyncAt: integration.lastSyncAt,
      selectedRepoCount,
      createdAt: integration.createdAt,
      updatedAt: integration.updatedAt,
    };
  }

  private async getOwnedIntegration(integrationId: string, userId: string) {
    const integration = await this.integrationModel.findOne({ _id: integrationId, userId });
    if (!integration) {
      throw new NotFoundException('Integration not found');
    }

    return integration;
  }

  private getAccessToken(integration: Integration) {
    if (!integration.accessToken) {
      throw new BadRequestException('Integration token is not configured');
    }

    try {
      return decryptToken(integration.accessToken, this.getTokenEncryptionKey());
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Unable to decrypt integration token',
      );
    }
  }

  private getTokenEncryptionKey() {
    return this.configService.get<string>('TOKEN_ENCRYPTION_KEY', '');
  }

  private getMetadataString(integration: Integration, key: string) {
    const metadata = integration.metadata ?? {};
    const value = (metadata as Record<string, unknown>)[key];
    return typeof value === 'string' ? value : '';
  }

  private requireMetadataString(integration: Integration, key: string, errorMessage: string) {
    const value = this.getMetadataString(integration, key).trim();
    if (!value) {
      throw new BadRequestException(errorMessage);
    }
    return value;
  }

  private normalizeGitlabBaseUrl(input: string) {
    const trimmed = input.trim();
    if (!trimmed) {
      return '';
    }

    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return withProtocol.replace(/\/+$/, '');
  }

  private normalizeJiraBaseUrl(input: string) {
    const trimmed = input.trim();
    if (!trimmed) {
      return '';
    }

    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    return withProtocol.replace(/\/+$/, '');
  }

  private async validateGitlabToken(
    baseUrl: string,
    token: string,
  ): Promise<GitlabTokenValidationResult> {
    const result = await this.gitlabRequest<GitlabUserResponse>(baseUrl, '/user', token);
    const scopes = this.parseScopeHeader(result.headers.get('x-oauth-scopes'));
    return {
      user: result.data,
      scopes,
      scopeSource: scopes.length > 0 ? 'x-oauth-scopes' : 'unavailable',
    };
  }

  private async validateJiraToken(baseUrl: string, email: string, token: string) {
    const result = await this.jiraRequest<JiraUserResponse>(
      baseUrl,
      '/rest/api/3/myself',
      email,
      token,
    );
    return result.data;
  }

  private async gitlabRequest<T>(
    baseUrl: string,
    path: string,
    token: string,
    query?: Record<string, string | number | boolean | undefined>,
  ) {
    const url = new URL(`/api/v4${path}`, `${baseUrl}/`);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value === undefined || value === null || value === '') {
        continue;
      }
      url.searchParams.set(key, String(value));
    }

    for (let attempt = 1; attempt <= this.providerRequestMaxAttempts; attempt += 1) {
      const res = await fetch(url, {
        headers: {
          'Private-Token': token,
          Accept: 'application/json',
        },
      });

      if (res.ok) {
        return { data: (await res.json()) as T, headers: res.headers };
      }

      const body = this.trimApiErrorBody(await res.text());
      if (
        attempt < this.providerRequestMaxAttempts &&
        this.isRetryableProviderStatus(res.status, res.headers)
      ) {
        await this.sleep(this.getProviderRetryDelayMs(res.headers, attempt));
        continue;
      }

      throw new BadRequestException(`GitLab API error: ${res.status}${body ? ` - ${body}` : ''}`);
    }

    throw new BadRequestException('GitLab API error: request failed after retries');
  }

  private jiraAuthHeader(email: string, token: string) {
    return `Basic ${Buffer.from(`${email}:${token}`).toString('base64')}`;
  }

  private async jiraRequest<T>(
    baseUrl: string,
    path: string,
    email: string,
    token: string,
    query?: Record<string, string | number | undefined>,
  ) {
    const url = new URL(path, `${baseUrl}/`);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value === undefined || value === null || value === '') {
        continue;
      }
      url.searchParams.set(key, String(value));
    }

    for (let attempt = 1; attempt <= this.providerRequestMaxAttempts; attempt += 1) {
      const res = await fetch(url, {
        headers: {
          Authorization: this.jiraAuthHeader(email, token),
          Accept: 'application/json',
        },
      });

      if (res.ok) {
        return { data: (await res.json()) as T, headers: res.headers };
      }

      const body = this.trimApiErrorBody(await res.text());
      if (
        attempt < this.providerRequestMaxAttempts &&
        this.isRetryableProviderStatus(res.status, res.headers)
      ) {
        await this.sleep(this.getProviderRetryDelayMs(res.headers, attempt));
        continue;
      }

      throw new BadRequestException(`Jira API error: ${res.status}${body ? ` - ${body}` : ''}`);
    }

    throw new BadRequestException('Jira API error: request failed after retries');
  }

  private async listAllGitlabPages<T>(
    baseUrl: string,
    path: string,
    token: string,
    baseQuery: Record<string, string | number | boolean | undefined>,
    maxPages = 25,
  ) {
    const items: T[] = [];
    let page = 1;

    while (page <= maxPages) {
      const result = await this.gitlabRequest<T[]>(baseUrl, path, token, {
        ...baseQuery,
        page,
      });

      items.push(...result.data);

      const nextPage = Number(result.headers.get('x-next-page') ?? '0');
      if (!Number.isFinite(nextPage) || nextPage <= page) {
        break;
      }
      page = nextPage;
    }

    return items;
  }

  private estimateGitlabTotal(headers: Headers, page: number, limit: number, currentCount: number) {
    const explicitTotal = Number(headers.get('x-total') ?? '');
    if (Number.isFinite(explicitTotal) && explicitTotal >= 0) {
      return explicitTotal;
    }

    const totalPages = Number(headers.get('x-total-pages') ?? '');
    if (Number.isFinite(totalPages) && totalPages > 0) {
      if (page >= totalPages) {
        return (page - 1) * limit + currentCount;
      }
      return totalPages * limit;
    }

    const nextPage = Number(headers.get('x-next-page') ?? '0');
    if (Number.isFinite(nextPage) && nextPage > page) {
      return nextPage * limit;
    }

    return (page - 1) * limit + currentCount;
  }

  private parseScopeHeader(rawHeader: string | null) {
    if (!rawHeader) {
      return [];
    }

    return Array.from(
      new Set(
        rawHeader
          .split(',')
          .map((entry) => entry.trim().toLowerCase())
          .filter(Boolean),
      ),
    ).sort((a, b) => a.localeCompare(b));
  }

  private async sleep(ms: number) {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private trimApiErrorBody(body: string) {
    const compact = body.replace(/\s+/g, ' ').trim();
    if (compact.length <= 280) {
      return compact;
    }
    return `${compact.slice(0, 277)}...`;
  }

  private isRetryableProviderStatus(status: number, headers: Headers) {
    if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
      return true;
    }

    if (status === 403) {
      const remaining = Number(headers.get('x-ratelimit-remaining') ?? '');
      return remaining === 0;
    }

    return false;
  }

  private getProviderRetryDelayMs(headers: Headers, attempt: number) {
    const retryAfter = Number(headers.get('retry-after') ?? '');
    if (Number.isFinite(retryAfter) && retryAfter >= 0) {
      return Math.min(retryAfter * 1000, this.providerRequestMaxDelayMs);
    }

    const resetEpoch = Number(headers.get('x-ratelimit-reset') ?? headers.get('ratelimit-reset') ?? '');
    if (Number.isFinite(resetEpoch) && resetEpoch > 1_000_000) {
      const msUntilReset = resetEpoch * 1000 - Date.now() + 300;
      return Math.min(
        Math.max(msUntilReset, this.providerRequestBaseDelayMs),
        this.providerRequestMaxDelayMs,
      );
    }

    const exponential = this.providerRequestBaseDelayMs * 2 ** Math.max(attempt - 1, 0);
    return Math.min(exponential, this.providerRequestMaxDelayMs);
  }

  private jiraDescriptionToText(
    description: string | { plain?: string; content?: unknown[] } | undefined,
  ) {
    if (!description) {
      return '';
    }

    if (typeof description === 'string') {
      return description;
    }

    if (typeof description.plain === 'string' && description.plain.trim()) {
      return description.plain.trim();
    }

    return '';
  }

  private async forEachWithConcurrency<T>(
    items: T[],
    concurrency: number,
    worker: (item: T) => Promise<void>,
  ) {
    if (items.length === 0) {
      return;
    }

    const queue = [...items];
    const workers = Array.from({ length: Math.max(concurrency, 1) }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) {
          continue;
        }
        await worker(item);
      }
    });

    await Promise.all(workers);
  }
}

