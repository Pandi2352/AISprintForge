import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class SyncRun extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Repo', required: true })
  repoId!: Types.ObjectId;

  @Prop({ default: 'pending', enum: ['pending', 'running', 'completed', 'failed'] })
  status!: string;

  @Prop({ default: 0 })
  issuesSynced!: number;

  @Prop({ default: 0 })
  prsSynced!: number;

  @Prop({ type: Date, default: Date.now })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  endedAt?: Date;

  @Prop()
  error?: string;
}

export const SyncRunSchema = SchemaFactory.createForClass(SyncRun);
