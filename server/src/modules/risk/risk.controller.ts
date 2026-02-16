import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RiskAlert } from '../../schemas/risk-alert.schema.js';
import { SprintService } from '../sprint/sprint.service.js';

@ApiTags('Risks')
@Controller('risks')
export class RiskController {
  constructor(
    @InjectModel(RiskAlert.name) private riskModel: Model<RiskAlert>,
    private readonly sprintService: SprintService,
  ) {}

  @Get(':sprintId')
  @ApiOperation({ summary: 'Get risk alerts for a sprint' })
  async getBySprint(@Param('sprintId') sprintId: string) {
    const recomputed = await this.sprintService.getOrRecomputeRiskAlertsBySprintId(sprintId);
    const risks =
      recomputed.length > 0
        ? recomputed
        : await this.riskModel.find({ sprintId }).sort({ createdAt: -1 });
    return { success: true, data: risks, message: 'Risk alerts retrieved' };
  }
}
