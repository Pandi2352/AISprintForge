import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export const integrationSyncRunStatuses = ['pending', 'running', 'completed', 'failed'] as const;
export type IntegrationSyncRunStatus = (typeof integrationSyncRunStatuses)[number];

@Schema({ timestamps: true })
export class IntegrationSyncRun extends Document {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Integration', index: true })
  integrationId!: Types.ObjectId;

  @Prop({ required: true, enum: integrationSyncRunStatuses, default: 'pending' })
  status!: IntegrationSyncRunStatus;

  @Prop({ default: 0 })
  projectsProcessed!: number;

  @Prop({ default: 0 })
  itemsProcessed!: number;

  @Prop({ default: '' })
  error!: string;

  @Prop({ default: '' })
  errorType!: string;

  @Prop({ default: '' })
  errorCode!: string;

  @Prop({ default: 0 })
  durationMs!: number;

  @Prop({ type: Object, default: {} })
  sourceMetadata!: Record<string, unknown>;

  @Prop({ type: Date, required: true, default: () => new Date() })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  endedAt?: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const IntegrationSyncRunSchema = SchemaFactory.createForClass(IntegrationSyncRun);
