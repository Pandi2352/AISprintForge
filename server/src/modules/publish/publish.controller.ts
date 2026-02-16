import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { PublishDto } from './dto/publish.dto.js';
import { PublishService } from './publish.service.js';

@ApiTags('Publish')
@UseGuards(AccessTokenGuard)
@Controller('publish')
export class PublishController {
  constructor(private readonly publishService: PublishService) {}

  @Post(':sprintId')
  @ApiOperation({ summary: 'Publish sprint documents to configured provider target' })
  async publish(
    @Param('sprintId') sprintId: string,
    @Body() body: PublishDto,
    @CurrentUser() user: { id: string },
  ) {
    const data = await this.publishService.publish(sprintId, body, user.id);
    return { success: true, data, message: 'Publish completed' };
  }
}
