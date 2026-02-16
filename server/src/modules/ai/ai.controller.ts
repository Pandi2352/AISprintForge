import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { AiService } from './ai.service.js';

class GenerateDto {
  @IsString()
  @IsNotEmpty()
  sprintId!: string;

  @IsOptional()
  @IsBoolean()
  force?: boolean;
}

@ApiTags('AI')
@Controller('ai')
export class AiController {
  constructor(private aiService: AiService) {}

  @Post('sprint-summary')
  @ApiOperation({ summary: 'Generate sprint summary' })
  async sprintSummary(@Body() body: GenerateDto) {
    const doc = await this.aiService.generateSprintSummary(body.sprintId, body.force);
    return { success: true, data: { document: doc }, message: 'Sprint summary generated' };
  }

  @Post('release-notes')
  @ApiOperation({ summary: 'Generate release notes' })
  async releaseNotes(@Body() body: GenerateDto) {
    const doc = await this.aiService.generateReleaseNotes(body.sprintId, body.force);
    return { success: true, data: { document: doc }, message: 'Release notes generated' };
  }

  @Post('tech-notes')
  @ApiOperation({ summary: 'Generate technical notes' })
  async techNotes(@Body() body: GenerateDto) {
    const doc = await this.aiService.generateTechNotes(body.sprintId, body.force);
    return { success: true, data: { document: doc }, message: 'Tech notes generated' };
  }

  @Post('merge-activity')
  @ApiOperation({ summary: 'Generate merge activity report' })
  async mergeActivity(@Body() body: GenerateDto) {
    const doc = await this.aiService.generateMergeActivityReport(body.sprintId, body.force);
    return { success: true, data: { document: doc }, message: 'Merge activity report generated' };
  }

  @Post('documents/:docId/regenerate')
  @ApiOperation({ summary: 'Regenerate existing document by doc id' })
  async regenerate(@Param('docId') docId: string) {
    const doc = await this.aiService.regenerateDocument(docId);
    return { success: true, data: { document: doc }, message: 'Document regenerated' };
  }
}
