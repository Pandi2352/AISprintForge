import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IntegrationService } from './integration.service.js';
import { CreateIntegrationDto } from './dto/create-integration.dto.js';
import { UpdateIntegrationDto } from './dto/update-integration.dto.js';
import { ListReposDto } from './dto/list-repos.dto.js';
import { SelectReposDto } from './dto/select-repos.dto.js';
import { CreateMappingDto } from './dto/create-mapping.dto.js';
import { UpdateMappingDto } from './dto/update-mapping.dto.js';
import { UpdateSyncScheduleDto } from './dto/update-sync-schedule.dto.js';
import { ListSyncHistoryDto } from './dto/list-sync-history.dto.js';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { IntegrationSchedulerService } from './integration-scheduler.service.js';

@ApiTags('Integrations')
@UseGuards(AccessTokenGuard)
@Controller('integrations')
export class IntegrationController {
  constructor(
    private readonly integrationService: IntegrationService,
    private readonly integrationSchedulerService: IntegrationSchedulerService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List integrations for the current user' })
  async list(@CurrentUser() user: { id: string }) {
    const data = await this.integrationService.list(user.id);
    return { success: true, data, message: 'Integrations retrieved' };
  }

  @Get('health')
  @ApiOperation({ summary: 'Get integrations health summary' })
  async health(@CurrentUser() user: { id: string }) {
    const data = await this.integrationService.health(user.id);
    return { success: true, data, message: 'Integrations health retrieved' };
  }

  @Get('sync/worker/health')
  @ApiOperation({ summary: 'Get background sync worker health' })
  async workerHealth() {
    const data = this.integrationSchedulerService.getHealth();
    return { success: true, data, message: 'Sync worker health retrieved' };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get integration details' })
  async getById(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.getById(id, user.id);
    return { success: true, data, message: 'Integration retrieved' };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new integration' })
  async create(@Body() dto: CreateIntegrationDto, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.create(dto, user.id);
    return { success: true, data, message: 'Integration created' };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update integration configuration' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateIntegrationDto,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.integrationService.update(id, dto, user.id);
    return { success: true, data, message: 'Integration updated' };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete integration and its selected projects' })
  async remove(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.remove(id, user.id);
    return { success: true, data, message: 'Integration deleted' };
  }

  @Get(':id/orgs')
  @ApiOperation({ summary: 'List organizations/projects container for an integration' })
  async listOrganizations(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.listOrganizations(id, user.id);
    return { success: true, data, message: 'Organizations retrieved' };
  }

  @Get(':id/repos')
  @ApiOperation({ summary: 'List repositories/projects for an integration' })
  async listRepositories(
    @Param('id') id: string,
    @Query() query: ListReposDto,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.integrationService.listRepositories(id, query, user.id);
    return { success: true, data, message: 'Repositories retrieved' };
  }

  @Post(':id/repos')
  @ApiOperation({ summary: 'Save selected repositories/projects for an integration' })
  async saveSelectedRepos(
    @Param('id') id: string,
    @Body() dto: SelectReposDto,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.integrationService.saveSelectedRepos(id, dto, user.id);
    return { success: true, data, message: 'Selected repositories updated' };
  }

  @Get(':id/repos/selected')
  @ApiOperation({ summary: 'Get currently selected repositories/projects' })
  async getSelectedRepos(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.getSelectedRepos(id, user.id);
    return { success: true, data, message: 'Selected repositories retrieved' };
  }

  @Get(':id/labels')
  @ApiOperation({ summary: 'Get labels/statuses from selected sources' })
  async getSourceLabels(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.getSourceLabels(id, user.id);
    return { success: true, data, message: 'Source labels retrieved' };
  }

  @Get(':id/mappings')
  @ApiOperation({ summary: 'Get integration field mappings' })
  async getMappings(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.getMappings(id, user.id);
    return { success: true, data, message: 'Mappings retrieved' };
  }

  @Post(':id/mappings/auto-detect')
  @ApiOperation({ summary: 'Auto-detect mappings from source labels' })
  async autoDetectMappings(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.autoDetectMappings(id, user.id);
    return { success: true, data, message: 'Mappings auto-detected' };
  }

  @Post(':id/mappings')
  @ApiOperation({ summary: 'Create a manual mapping' })
  async createMapping(
    @Param('id') id: string,
    @Body() dto: CreateMappingDto,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.integrationService.createMapping(id, dto, user.id);
    return { success: true, data, message: 'Mapping created' };
  }

  @Patch(':id/mappings/:mappingId')
  @ApiOperation({ summary: 'Update an existing mapping' })
  async updateMapping(
    @Param('id') id: string,
    @Param('mappingId') mappingId: string,
    @Body() dto: UpdateMappingDto,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.integrationService.updateMapping(id, mappingId, dto, user.id);
    return { success: true, data, message: 'Mapping updated' };
  }

  @Delete(':id/mappings/:mappingId')
  @ApiOperation({ summary: 'Delete a mapping' })
  async deleteMapping(
    @Param('id') id: string,
    @Param('mappingId') mappingId: string,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.integrationService.deleteMapping(id, mappingId, user.id);
    return { success: true, data, message: 'Mapping deleted' };
  }

  @Put(':id/sync/schedule')
  @ApiOperation({ summary: 'Set or update sync schedule' })
  async updateSyncSchedule(
    @Param('id') id: string,
    @Body() dto: UpdateSyncScheduleDto,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.integrationService.updateSyncSchedule(id, dto, user.id);
    return { success: true, data, message: 'Sync schedule updated' };
  }

  @Get(':id/sync/schedule')
  @ApiOperation({ summary: 'Get sync schedule' })
  async getSyncSchedule(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.getSyncSchedule(id, user.id);
    return { success: true, data, message: 'Sync schedule retrieved' };
  }

  @Post(':id/sync')
  @ApiOperation({ summary: 'Trigger immediate sync run' })
  async triggerSync(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.triggerSync(id, user.id);
    return { success: true, data, message: 'Sync triggered' };
  }

  @Get(':id/sync/status')
  @ApiOperation({ summary: 'Get latest sync status' })
  async getSyncStatus(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    const data = await this.integrationService.getSyncStatus(id, user.id);
    return { success: true, data, message: 'Sync status retrieved' };
  }

  @Get(':id/sync/history')
  @ApiOperation({ summary: 'Get sync history' })
  async getSyncHistory(
    @Param('id') id: string,
    @Query() query: ListSyncHistoryDto,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.integrationService.getSyncHistory(id, query, user.id);
    return { success: true, data, message: 'Sync history retrieved' };
  }
}
