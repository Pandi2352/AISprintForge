import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export const syncFrequencies = ['realtime', 'hourly', 'daily', 'weekly', 'manual'] as const;
export type SyncFrequency = (typeof syncFrequencies)[number];

@Schema({ timestamps: true })
export class SyncSchedule extends Document {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Integration', unique: true, index: true })
  integrationId!: Types.ObjectId;

  @Prop({ required: true, enum: syncFrequencies, default: 'manual' })
  frequency!: SyncFrequency;

  @Prop({ default: '' })
  cronExpression!: string;

  @Prop({ default: '02:00' })
  timeOfDay!: string;

  @Prop({ default: 'UTC' })
  timezone!: string;

  @Prop({ default: true })
  isEnabled!: boolean;

  @Prop({ type: Date, default: null })
  nextRunAt?: Date | null;

  @Prop({ type: Date, default: null })
  lastRunAt?: Date | null;

  @Prop({ type: Date, default: null })
  lastSuccessAt?: Date | null;

  @Prop({ type: Date, default: null })
  lastFailureAt?: Date | null;

  @Prop({ default: 0 })
  consecutiveFailures!: number;

  @Prop({ default: '' })
  lastError!: string;

  @Prop({ default: '' })
  failureAlert!: string;

  @Prop({ default: 'idle', enum: ['idle', 'running', 'healthy', 'degraded'] })
  workerStatus!: 'idle' | 'running' | 'healthy' | 'degraded';

  @Prop({ type: Date, default: null })
  lastWorkerHeartbeatAt?: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const SyncScheduleSchema = SchemaFactory.createForClass(SyncSchedule);
