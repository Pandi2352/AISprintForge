import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { SprintService } from './sprint.service.js';

@ApiTags('Sprints')
@Controller('sprints')
export class SprintController {
  constructor(private sprintService: SprintService) {}

  @Get('by-repo')
  @ApiOperation({ summary: 'List sprints by repository fullName (supports nested GitLab paths)' })
  @ApiQuery({ name: 'fullName', required: true, description: 'Full repository name e.g. owner/repo or group/subgroup/project' })
  async listSprintsByFullName(@Query('fullName') fullName: string) {
    if (!fullName?.trim()) {
      return { success: false, data: [], message: 'fullName query parameter is required' };
    }
    const sprints = await this.sprintService.listSprintsByFullName(fullName);
    return { success: true, data: sprints, message: 'Sprints retrieved' };
  }

  @Get('by-repo/:sprintId')
  @ApiOperation({ summary: 'Get sprint detail by repository fullName' })
  async getDetailByFullName(
    @Param('sprintId') sprintId: string,
    @Query('fullName') fullName: string,
  ) {
    if (!fullName?.trim()) {
      return { success: false, data: null, message: 'fullName query parameter is required' };
    }
    const detail = await this.sprintService.getSprintDetailByFullName(fullName, sprintId);
    return { success: true, data: detail, message: 'Sprint detail retrieved' };
  }

  @Get(':owner/:repo')
  @ApiOperation({ summary: 'List sprints for a repository' })
  async listSprints(@Param('owner') owner: string, @Param('repo') repo: string) {
    const sprints = await this.sprintService.listSprints(owner, repo);
    return { success: true, data: sprints, message: 'Sprints retrieved' };
  }

  @Get(':owner/:repo/:sprintId')
  @ApiOperation({ summary: 'Get sprint detail' })
  async getDetail(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Param('sprintId') sprintId: string,
  ) {
    const detail = await this.sprintService.getSprintDetail(owner, repo, sprintId);
    return { success: true, data: detail, message: 'Sprint detail retrieved' };
  }

  @Get(':owner/:repo/:sprintId/items')
  @ApiOperation({ summary: 'Get sprint items' })
  async getItems(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Param('sprintId') sprintId: string,
  ) {
    const items = await this.sprintService.getSprintItems(owner, repo, sprintId);
    return { success: true, data: items, message: 'Sprint items retrieved' };
  }
}
