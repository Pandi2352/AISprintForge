import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Sprint extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Repo', required: true })
  repoId!: Types.ObjectId;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true, type: Date })
  startDate!: Date;

  @Prop({ required: true, type: Date })
  endDate!: Date;

  @Prop({ default: 'planned', enum: ['planned', 'active', 'completed'] })
  status!: string;

  @Prop({ default: 0 })
  totalItems!: number;

  @Prop({ default: 0 })
  completedItems!: number;

  @Prop({ default: 0 })
  carryOverItems!: number;
}

export const SprintSchema = SchemaFactory.createForClass(Sprint);
