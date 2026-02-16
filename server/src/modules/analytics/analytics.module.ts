import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AnalyticsController } from './analytics.controller.js';
import { AnalyticsService } from './analytics.service.js';
import { Sprint, SprintSchema } from '../../schemas/sprint.schema.js';
import { SprintItem, SprintItemSchema } from '../../schemas/sprint-item.schema.js';
import { RiskAlert, RiskAlertSchema } from '../../schemas/risk-alert.schema.js';
import { Repo, RepoSchema } from '../../schemas/repo.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Sprint.name, schema: SprintSchema },
      { name: SprintItem.name, schema: SprintItemSchema },
      { name: RiskAlert.name, schema: RiskAlertSchema },
      { name: Repo.name, schema: RepoSchema },
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
})
export class AnalyticsModule {}
