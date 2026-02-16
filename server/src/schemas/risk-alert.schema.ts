import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class RiskAlert extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Sprint', required: true })
  sprintId!: Types.ObjectId;

  @Prop({
    required: true,
    enum: [
      'high_carryover',
      'long_running_issue',
      'late_merge',
      'blocked_items',
      'inactive_issue',
    ],
  })
  type!: string;

  @Prop({ required: true, enum: ['low', 'medium', 'high', 'critical'] })
  severity!: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  description!: string;
}

export const RiskAlertSchema = SchemaFactory.createForClass(RiskAlert);
