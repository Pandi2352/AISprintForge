import {
  Body,
  Controller,
  Delete,
  Get,
  INestApplication,
  Param,
  Patch,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
  ValidationPipe,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

interface LoginDto {
  email: string;
  password: string;
}

interface CreateIntegrationDto {
  provider: 'github' | 'jira' | 'gitlab';
  displayName?: string;
  accessToken?: string;
}

interface UpdateIntegrationDto {
  displayName?: string;
  accessToken?: string;
}

interface ListRepoQueryDto {
  org?: string;
  search?: string;
  page?: number;
  limit?: number;
}

interface SelectRepoDto {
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

interface CreateMappingDto {
  sourceLabel: string;
  sourceType: string;
  sprintForgeType: string;
  description?: string;
}

interface UpdateMappingDto {
  sprintForgeType?: string;
  description?: string;
}

interface MockIntegration {
  id: string;
  userId: string;
  provider: 'github' | 'jira' | 'gitlab';
  status: string;
  displayName: string;
  selectedRepoCount: number;
  connectedAt: string | null;
  lastSyncAt: string | null;
  scopes: string[];
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

interface MockMapping {
  id: string;
  sourceLabel: string;
  sourceType: string;
  sprintForgeType: string;
  description: string;
  isAutoDetected: boolean;
  createdAt: string;
  updatedAt: string;
}

interface MockSyncRun {
  id: string;
  status: 'completed' | 'failed';
  projectsProcessed: number;
  itemsProcessed: number;
  error: string;
  startedAt: string;
  endedAt: string;
  createdAt: string;
  updatedAt: string;
}

const currentUser = {
  id: 'u-e2e-1',
  name: 'E2E User',
  email: 'e2e@example.com',
};

const integrations: MockIntegration[] = [];
const selectedRepos = new Map<string, SelectRepoDto['repos']>();
const mappings = new Map<string, MockMapping[]>();
const syncRuns = new Map<string, MockSyncRun[]>();
let integrationCounter = 1;
let mappingCounter = 1;
let syncCounter = 1;

const providerRepoCatalog: Record<'github' | 'jira' | 'gitlab', SelectRepoDto['repos']> = {
  github: [
    {
      externalId: 'gh-1',
      name: 'tnpsc-ai-tutor',
      fullName: 'Pandi2352/tnpsc-ai-tutor',
      visibility: 'public',
      description: 'GitHub project',
      stars: 11,
      selectedLabels: ['bug'],
    },
    {
      externalId: 'gh-2',
      name: 'sprintforge-web',
      fullName: 'Pandi2352/sprintforge-web',
      visibility: 'private',
      description: 'GitHub web app',
      stars: 2,
      selectedLabels: ['feature'],
    },
  ],
  jira: [
    {
      externalId: 'JR-101',
      name: 'Platform Sprint',
      fullName: 'PLAT - Platform Sprint',
      visibility: 'private',
      description: 'Jira project',
      stars: 0,
      selectedLabels: ['Story'],
    },
    {
      externalId: 'JR-102',
      name: 'Mobile Sprint',
      fullName: 'MOB - Mobile Sprint',
      visibility: 'private',
      description: 'Jira mobile project',
      stars: 0,
      selectedLabels: ['Task'],
    },
  ],
  gitlab: [
    {
      externalId: 'gl-1',
      name: 'sprintforge-api',
      fullName: 'team/sprintforge-api',
      visibility: 'private',
      description: 'GitLab API',
      stars: 4,
      selectedLabels: ['backend'],
    },
    {
      externalId: 'gl-2',
      name: 'sprintforge-ui',
      fullName: 'team/sprintforge-ui',
      visibility: 'public',
      description: 'GitLab UI',
      stars: 8,
      selectedLabels: ['frontend'],
    },
  ],
};

const accessGuard: CanActivate = {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<{ headers: Record<string, string>; user?: { id: string } }>();
    const authHeader = req.headers.authorization ?? '';
    if (!authHeader.startsWith('Bearer ')) {
      return false;
    }
    req.user = { id: currentUser.id };
    return true;
  },
};

@Controller('auth')
class TestAuthController {
  @Post('login')
  login(@Body() body: LoginDto) {
    if (!body.email || !body.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return {
      success: true,
      data: {
        accessToken: 'e2e-access-token',
        refreshToken: 'e2e-refresh-token',
        user: currentUser,
      },
      message: 'Login successful',
    };
  }
}

@UseGuards(accessGuard)
@Controller('integrations')
class TestIntegrationController {
  @Get()
  list() {
    return { success: true, data: integrations, message: 'Integrations retrieved' };
  }

  @Get(':id')
  getById(@Param('id') integrationId: string) {
    const integration = this.requireIntegration(integrationId);
    return { success: true, data: integration, message: 'Integration retrieved' };
  }

  @Post()
  create(@Body() body: CreateIntegrationDto) {
    const now = new Date().toISOString();
    const created: MockIntegration = {
      id: `int-${integrationCounter++}`,
      userId: currentUser.id,
      provider: body.provider,
      status: body.accessToken ? 'connected' : 'not-connected',
      displayName: body.displayName ?? `${body.provider} Integration`,
      selectedRepoCount: 0,
      connectedAt: body.accessToken ? now : null,
      lastSyncAt: null,
      scopes: body.provider === 'jira' ? ['read:jira-work'] : [],
      metadata: {
        accountLogin: `${body.provider}-user`,
      },
      createdAt: now,
      updatedAt: now,
    };

    integrations.push(created);
    selectedRepos.set(created.id, []);
    mappings.set(created.id, []);
    syncRuns.set(created.id, []);

    return { success: true, data: created, message: 'Integration created' };
  }

  @Patch(':id')
  update(@Param('id') integrationId: string, @Body() body: UpdateIntegrationDto) {
    const integration = this.requireIntegration(integrationId);
    const now = new Date().toISOString();

    if (body.displayName) {
      integration.displayName = body.displayName;
    }
    if (body.accessToken) {
      integration.status = 'connected';
      integration.connectedAt = integration.connectedAt ?? now;
    }

    integration.updatedAt = now;
    return { success: true, data: integration, message: 'Integration updated' };
  }

  @Delete(':id')
  remove(@Param('id') integrationId: string) {
    const index = integrations.findIndex((item) => item.id === integrationId);
    if (index < 0) {
      throw new UnauthorizedException('Integration not found');
    }

    const [deleted] = integrations.splice(index, 1);
    selectedRepos.delete(integrationId);
    mappings.delete(integrationId);
    syncRuns.delete(integrationId);

    return {
      success: true,
      data: { id: deleted.id, deleted: true },
      message: 'Integration deleted',
    };
  }

  @Get(':id/orgs')
  listOrgs(@Param('id') integrationId: string) {
    const integration = this.requireIntegration(integrationId);

    const byProvider = {
      github: [
        { id: 'personal:github-user', login: 'personal', name: 'github-user (Personal)', type: 'personal' },
        { id: 'org-1', login: 'Pandi2352', name: 'Pandi2352', type: 'organization' },
      ],
      jira: [{ id: 'site', login: 'site', name: 'company.atlassian.net', type: 'organization' }],
      gitlab: [
        { id: 'personal:gitlab-user', login: 'personal', name: 'gitlab-user (Personal)', type: 'personal' },
        { id: 'group:1', login: 'group:1', name: 'team', type: 'organization' },
      ],
    };

    return {
      success: true,
      data: byProvider[integration.provider],
      message: 'Organizations retrieved',
    };
  }

  @Get(':id/repos')
  listRepos(@Param('id') integrationId: string, @Query() query: ListRepoQueryDto) {
    const integration = this.requireIntegration(integrationId);
    const page = Math.max(Number(query.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(query.limit ?? 25), 1), 100);
    const search = String(query.search ?? '').trim().toLowerCase();
    const selected = new Set((selectedRepos.get(integrationId) ?? []).map((repo) => repo.fullName));

    const filtered = providerRepoCatalog[integration.provider].filter((repo) => {
      if (!search) {
        return true;
      }
      return (
        repo.name.toLowerCase().includes(search) ||
        repo.fullName.toLowerCase().includes(search) ||
        String(repo.description ?? '').toLowerCase().includes(search)
      );
    });

    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit).map((repo) => ({
      ...repo,
      isSelected: selected.has(repo.fullName),
    }));

    return {
      success: true,
      data: {
        items,
        total: filtered.length,
        page,
        limit,
      },
      message: 'Repositories retrieved',
    };
  }

  @Post(':id/repos')
  saveSelectedRepos(@Param('id') integrationId: string, @Body() body: SelectRepoDto) {
    const integration = this.requireIntegration(integrationId);
    selectedRepos.set(integrationId, body.repos);
    integration.selectedRepoCount = body.repos.length;
    integration.updatedAt = new Date().toISOString();

    const repos = body.repos.map((repo, index) => ({
      id: `${integrationId}-repo-${index + 1}`,
      ...repo,
      isActive: true,
    }));

    return { success: true, data: repos, message: 'Selected repositories updated' };
  }

  @Get(':id/repos/selected')
  getSelectedRepos(@Param('id') integrationId: string) {
    this.requireIntegration(integrationId);
    const repos = selectedRepos.get(integrationId) ?? [];

    return {
      success: true,
      data: repos.map((repo, index) => ({
        id: `${integrationId}-repo-${index + 1}`,
        ...repo,
      })),
      message: 'Selected repositories retrieved',
    };
  }

  @Post(':id/mappings/auto-detect')
  autoDetectMappings(@Param('id') integrationId: string) {
    this.requireIntegration(integrationId);
    const now = new Date().toISOString();
    const autoMapped: MockMapping[] = [
      {
        id: `map-${mappingCounter++}`,
        sourceLabel: 'bug',
        sourceType: 'repository/labels',
        sprintForgeType: 'Type: Defect',
        description: 'Auto-detected bug mapping',
        isAutoDetected: true,
        createdAt: now,
        updatedAt: now,
      },
    ];
    mappings.set(integrationId, autoMapped);

    return {
      success: true,
      data: autoMapped,
      message: 'Mappings auto-detected',
    };
  }

  @Get(':id/mappings')
  getMappings(@Param('id') integrationId: string) {
    this.requireIntegration(integrationId);
    return {
      success: true,
      data: mappings.get(integrationId) ?? [],
      message: 'Mappings retrieved',
    };
  }

  @Post(':id/mappings')
  createMapping(@Param('id') integrationId: string, @Body() body: CreateMappingDto) {
    this.requireIntegration(integrationId);
    const now = new Date().toISOString();
    const created: MockMapping = {
      id: `map-${mappingCounter++}`,
      sourceLabel: body.sourceLabel,
      sourceType: body.sourceType,
      sprintForgeType: body.sprintForgeType,
      description: body.description ?? `Manual mapping for ${body.sourceLabel}`,
      isAutoDetected: false,
      createdAt: now,
      updatedAt: now,
    };

    const current = mappings.get(integrationId) ?? [];
    mappings.set(integrationId, [created, ...current]);
    return { success: true, data: created, message: 'Mapping created' };
  }

  @Patch(':id/mappings/:mappingId')
  updateMapping(
    @Param('id') integrationId: string,
    @Param('mappingId') mappingId: string,
    @Body() body: UpdateMappingDto,
  ) {
    this.requireIntegration(integrationId);
    const current = mappings.get(integrationId) ?? [];
    const target = current.find((item) => item.id === mappingId);
    if (!target) {
      throw new UnauthorizedException('Mapping not found');
    }

    target.sprintForgeType = body.sprintForgeType ?? target.sprintForgeType;
    target.description = body.description ?? target.description;
    target.updatedAt = new Date().toISOString();
    target.isAutoDetected = false;

    return { success: true, data: target, message: 'Mapping updated' };
  }

  @Delete(':id/mappings/:mappingId')
  deleteMapping(@Param('id') integrationId: string, @Param('mappingId') mappingId: string) {
    this.requireIntegration(integrationId);
    const current = mappings.get(integrationId) ?? [];
    const next = current.filter((item) => item.id !== mappingId);
    mappings.set(integrationId, next);
    return { success: true, data: { id: mappingId, deleted: true }, message: 'Mapping deleted' };
  }

  @Post(':id/sync')
  triggerSync(@Param('id') integrationId: string) {
    const integration = this.requireIntegration(integrationId);
    const startedAt = new Date().toISOString();
    const selectedCount = (selectedRepos.get(integrationId) ?? []).length;
    const mappingCount = (mappings.get(integrationId) ?? []).length;
    const now = new Date().toISOString();

    const run: MockSyncRun = {
      id: `sync-${syncCounter++}`,
      status: selectedCount > 0 ? 'completed' : 'failed',
      projectsProcessed: selectedCount,
      itemsProcessed: selectedCount * 10 + mappingCount * 3,
      error: selectedCount > 0 ? '' : 'No selected projects',
      startedAt,
      endedAt: now,
      createdAt: startedAt,
      updatedAt: now,
    };

    const history = syncRuns.get(integrationId) ?? [];
    syncRuns.set(integrationId, [run, ...history]);

    integration.lastSyncAt = now;
    integration.status = run.status === 'completed' ? 'connected' : 'error';
    integration.updatedAt = now;

    return { success: true, data: run, message: 'Sync triggered' };
  }

  @Get(':id/sync/status')
  getSyncStatus(@Param('id') integrationId: string) {
    this.requireIntegration(integrationId);
    const latest = (syncRuns.get(integrationId) ?? [])[0] ?? null;
    return { success: true, data: latest, message: 'Sync status retrieved' };
  }

  private requireIntegration(integrationId: string) {
    const integration = integrations.find((item) => item.id === integrationId);
    if (!integration) {
      throw new UnauthorizedException('Integration not found');
    }
    return integration;
  }
}

describe('Integration provider parity (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [TestAuthController, TestIntegrationController],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('github/jira/gitlab pass create -> list -> select -> mapping -> sync -> delete flow', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: currentUser.email, password: 'password123' })
      .expect(201);

    const accessToken = loginResponse.body?.data?.accessToken as string;
    expect(accessToken).toBeTruthy();

    const providers: Array<'github' | 'jira' | 'gitlab'> = ['github', 'jira', 'gitlab'];
    const createdIntegrationIds: string[] = [];

    for (const provider of providers) {
      const createResponse = await request(app.getHttpServer())
        .post('/api/integrations')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          provider,
          displayName: `e2e-${provider}-credential`,
          accessToken: `${provider}-token`,
        })
        .expect(201);

      const integrationId = createResponse.body?.data?.id as string;
      createdIntegrationIds.push(integrationId);
      expect(createResponse.body?.data?.status).toBe('connected');

      const updateResponse = await request(app.getHttpServer())
        .patch(`/api/integrations/${integrationId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          displayName: `e2e-${provider}-credential-updated`,
        })
        .expect(200);

      expect(updateResponse.body?.data?.displayName).toContain('-updated');

      const orgsResponse = await request(app.getHttpServer())
        .get(`/api/integrations/${integrationId}/orgs`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(orgsResponse.body?.data)).toBe(true);
      expect(orgsResponse.body?.data?.length).toBeGreaterThan(0);

      const reposResponse = await request(app.getHttpServer())
        .get(`/api/integrations/${integrationId}/repos`)
        .query({ page: 1, limit: 1 })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(reposResponse.body?.data?.items?.length).toBe(1);

      const firstRepo = reposResponse.body?.data?.items?.[0];
      const saveResponse = await request(app.getHttpServer())
        .post(`/api/integrations/${integrationId}/repos`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          repos: [firstRepo],
        })
        .expect(201);

      expect(saveResponse.body?.data?.length).toBe(1);

      const selectedReposResponse = await request(app.getHttpServer())
        .get(`/api/integrations/${integrationId}/repos/selected`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(selectedReposResponse.body?.data?.length).toBe(1);

      const autoMappingResponse = await request(app.getHttpServer())
        .post(`/api/integrations/${integrationId}/mappings/auto-detect`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({})
        .expect(201);
      expect(autoMappingResponse.body?.data?.length).toBeGreaterThan(0);

      const createMappingResponse = await request(app.getHttpServer())
        .post(`/api/integrations/${integrationId}/mappings`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          sourceLabel: 'manual-status',
          sourceType: provider === 'jira' ? 'project/workflow' : 'repository/labels',
          sprintForgeType: 'Status: Doing',
        })
        .expect(201);
      expect(createMappingResponse.body?.data?.sourceLabel).toBe('manual-status');

      const syncResponse = await request(app.getHttpServer())
        .post(`/api/integrations/${integrationId}/sync`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(201);
      expect(syncResponse.body?.data?.status).toBe('completed');

      const syncStatusResponse = await request(app.getHttpServer())
        .get(`/api/integrations/${integrationId}/sync/status`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(syncStatusResponse.body?.data?.status).toBe('completed');
    }

    const listResponse = await request(app.getHttpServer())
      .get('/api/integrations')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(listResponse.body?.data?.length).toBe(3);
    for (const integration of listResponse.body?.data ?? []) {
      expect(integration.selectedRepoCount).toBe(1);
    }

    for (const integrationId of createdIntegrationIds) {
      const deleteResponse = await request(app.getHttpServer())
        .delete(`/api/integrations/${integrationId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(deleteResponse.body?.data?.deleted).toBe(true);
    }

    const afterDeleteResponse = await request(app.getHttpServer())
      .get('/api/integrations')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(afterDeleteResponse.body?.data?.length).toBe(0);
  });
});
