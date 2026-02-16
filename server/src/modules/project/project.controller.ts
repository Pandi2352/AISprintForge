import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ProjectService } from './project.service.js';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ChatReportDto, ChatReportTelegramDto } from './dto/chat-report.dto.js';

@ApiTags('Project')
@Controller('project')
export class ProjectController {
  constructor(private projectService: ProjectService) {}

  @Get('by-repo/issues')
  @ApiOperation({ summary: 'Get issues for a repository by fullName' })
  async getIssues(
    @Query('fullName') fullName: string,
    @Query('state') state?: string,
  ) {
    const data = await this.projectService.getIssuesByFullName(fullName, state);
    return { success: true, data, message: 'Issues retrieved' };
  }

  @Get('by-repo/pull-requests')
  @ApiOperation({ summary: 'Get pull requests for a repository by fullName' })
  async getPullRequests(
    @Query('fullName') fullName: string,
    @Query('state') state?: string,
  ) {
    const data = await this.projectService.getPullRequestsByFullName(fullName, state);
    return { success: true, data, message: 'Pull requests retrieved' };
  }

  @Get('by-repo/milestones')
  @ApiOperation({ summary: 'Get milestones for a repository by fullName' })
  async getMilestones(
    @Query('fullName') fullName: string,
    @Query('state') state?: string,
  ) {
    const data = await this.projectService.getMilestonesByFullName(fullName, state);
    return { success: true, data, message: 'Milestones retrieved' };
  }

  @Get('by-repo/summary')
  @ApiOperation({ summary: 'Get dashboard summary for a repository by fullName' })
  async getSummary(@Query('fullName') fullName: string) {
    const data = await this.projectService.getDashboardSummaryByFullName(fullName);
    return { success: true, data, message: 'Summary retrieved' };
  }

  @Post('chat-report')
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: 'Generate an AI chat report from a natural-language query' })
  async generateChatReport(@Body() dto: ChatReportDto) {
    const data = await this.projectService.generateChatReport(dto.fullName, dto.query);
    return { success: true, data, message: 'Chat report generated' };
  }

  @Post('chat-report/telegram')
  @UseGuards(AccessTokenGuard)
  @ApiOperation({ summary: 'Send a chat report to Telegram' })
  async sendChatReportToTelegram(
    @CurrentUser() user: { id: string },
    @Body() dto: ChatReportTelegramDto,
  ) {
    const data = await this.projectService.sendReportToTelegram(user.id, dto.content, dto.title);
    return { success: true, data, message: 'Report sent to Telegram' };
  }
}
