import { Controller, Post, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { SyncService } from './sync.service.js';

@ApiTags('Sync')
@Controller('sync')
export class SyncController {
  constructor(private syncService: SyncService) {}

  @Post(':owner/:repo')
  @ApiOperation({ summary: 'Trigger sync for a GitHub repository' })
  async triggerSync(@Param('owner') owner: string, @Param('repo') repo: string) {
    const result = await this.syncService.syncRepo(owner, repo);
    return { success: true, data: result, message: 'Sync completed' };
  }

  @Get(':syncId/status')
  @ApiOperation({ summary: 'Get sync run status' })
  async getSyncStatus(@Param('syncId') syncId: string) {
    const syncRun = await this.syncService.getSyncStatus(syncId);
    return { success: true, data: syncRun, message: 'Sync status retrieved' };
  }
}
