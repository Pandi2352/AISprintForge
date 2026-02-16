import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class SprintItem extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Sprint', required: true })
  sprintId!: Types.ObjectId;

  @Prop({ required: true })
  issueNumber!: number;

  @Prop({ required: true })
  title!: string;

  @Prop({ default: 'planned', enum: ['planned', 'done', 'carryover'] })
  status!: string;

  @Prop({ type: [String], default: [] })
  labels!: string[];

  @Prop({ type: [String], default: [] })
  assignees!: string[];
}

export const SprintItemSchema = SchemaFactory.createForClass(SprintItem);
