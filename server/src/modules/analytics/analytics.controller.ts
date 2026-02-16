import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service.js';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('by-repo/trends')
  @ApiOperation({ summary: 'Get sprint trends by fullName (supports nested GitLab paths)' })
  async getSprintTrendsByFullName(
    @Query('fullName') fullName: string,
    @Query('limit') limit?: string,
  ) {
    if (!fullName?.trim()) return { success: false, data: [], message: 'fullName required' };
    const data = await this.analyticsService.getSprintTrendsByFullName(fullName, limit ? parseInt(limit, 10) : 10);
    return { success: true, data, message: 'Sprint trends retrieved' };
  }

  @Get('by-repo/risks')
  @ApiOperation({ summary: 'Get risk analytics by fullName' })
  async getRiskAnalyticsByFullName(@Query('fullName') fullName: string) {
    if (!fullName?.trim()) return { success: false, data: { byType: {}, bySeverity: {}, timeline: [] }, message: 'fullName required' };
    const data = await this.analyticsService.getRiskAnalyticsByFullName(fullName);
    return { success: true, data, message: 'Risk analytics retrieved' };
  }

  @Get('by-repo/team')
  @ApiOperation({ summary: 'Get team analytics by fullName' })
  async getTeamAnalyticsByFullName(@Query('fullName') fullName: string) {
    if (!fullName?.trim()) return { success: false, data: [], message: 'fullName required' };
    const data = await this.analyticsService.getTeamAnalyticsByFullName(fullName);
    return { success: true, data, message: 'Team analytics retrieved' };
  }

  @Get('by-repo/comparison')
  @ApiOperation({ summary: 'Get sprint comparison by fullName' })
  async getSprintComparisonByFullName(@Query('fullName') fullName: string) {
    if (!fullName?.trim()) return { success: false, data: [], message: 'fullName required' };
    const data = await this.analyticsService.getSprintComparisonByFullName(fullName);
    return { success: true, data, message: 'Sprint comparison retrieved' };
  }

  @Get('sprints/:owner/:repo/trends')
  @ApiOperation({ summary: 'Get sprint trends (velocity, health, completion)' })
  async getSprintTrends(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
    @Query('limit') limit?: string,
  ) {
    const data = await this.analyticsService.getSprintTrends(
      owner,
      repo,
      limit ? parseInt(limit, 10) : 10,
    );
    return { success: true, data, message: 'Sprint trends retrieved' };
  }

  @Get('risks/:owner/:repo')
  @ApiOperation({ summary: 'Get risk distribution and frequency' })
  async getRiskAnalytics(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
  ) {
    const data = await this.analyticsService.getRiskAnalytics(owner, repo);
    return { success: true, data, message: 'Risk analytics retrieved' };
  }

  @Get('team/:owner/:repo')
  @ApiOperation({ summary: 'Get team contribution analytics' })
  async getTeamAnalytics(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
  ) {
    const data = await this.analyticsService.getTeamAnalytics(owner, repo);
    return { success: true, data, message: 'Team analytics retrieved' };
  }

  @Get('sprints/:owner/:repo/comparison')
  @ApiOperation({ summary: 'Get sprint comparison table data' })
  async getSprintComparison(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
  ) {
    const data = await this.analyticsService.getSprintComparison(owner, repo);
    return { success: true, data, message: 'Sprint comparison retrieved' };
  }
}
