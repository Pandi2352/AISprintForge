import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Milestone extends Document {
  @Prop({ required: true })
  externalId!: number;

  @Prop({ required: true })
  number!: number;

  @Prop({ required: true })
  title!: string;

  @Prop({ default: '' })
  description?: string;

  @Prop({ default: 'open' })
  state!: string;

  @Prop({ type: Date, default: null })
  dueOn?: Date;

  @Prop({ type: Date, default: null })
  closedAt?: Date;

  @Prop({ default: 0 })
  openIssues!: number;

  @Prop({ default: 0 })
  closedIssues!: number;

  @Prop({ required: true })
  url!: string;

  @Prop({ type: Types.ObjectId, ref: 'Repo', required: true })
  repoId!: Types.ObjectId;
}

export const MilestoneSchema = SchemaFactory.createForClass(Milestone);
