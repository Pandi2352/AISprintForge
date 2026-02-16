import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Issue extends Document {
  @Prop({ required: true })
  githubId!: number;

  @Prop({ required: true })
  number!: number;

  @Prop({ required: true })
  title!: string;

  @Prop({ default: 'open' })
  state!: string;

  @Prop({ type: [String], default: [] })
  labels!: string[];

  @Prop({ type: [String], default: [] })
  assignees!: string[];

  @Prop({ required: true, type: Date })
  githubCreatedAt!: Date;

  @Prop({ type: Date, default: null })
  closedAt?: Date;

  @Prop({ required: true })
  url!: string;

  @Prop({ type: Types.ObjectId, ref: 'Repo', required: true })
  repoId!: Types.ObjectId;
}

export const IssueSchema = SchemaFactory.createForClass(Issue);
