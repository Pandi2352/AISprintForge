import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RiskController } from './risk.controller.js';
import { RiskAlert, RiskAlertSchema } from '../../schemas/risk-alert.schema.js';
import { SprintModule } from '../sprint/sprint.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: RiskAlert.name, schema: RiskAlertSchema }]),
    SprintModule,
  ],
  controllers: [RiskController],
})
export class RiskModule {}
