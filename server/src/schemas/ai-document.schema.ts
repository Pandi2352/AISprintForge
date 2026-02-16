import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class AiDocument extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Sprint', required: true })
  sprintId!: Types.ObjectId;

  @Prop({
    required: true,
    enum: ['sprint_summary', 'release_notes', 'tech_notes', 'merge_activity'],
  })
  type!: string;

  @Prop({ required: true, type: String })
  content!: string;

  @Prop({ required: true })
  aiModel!: string;

  @Prop({ default: 0 })
  tokens!: number;

  @Prop({ default: 0 })
  latencyMs!: number;

  @Prop({ default: 'v1' })
  promptVersion!: string;

  @Prop({ type: Object, default: {} })
  generationMeta!: Record<string, unknown>;
}

export const AiDocumentSchema = SchemaFactory.createForClass(AiDocument);
