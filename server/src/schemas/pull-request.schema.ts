import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class PullRequest extends Document {
  @Prop({ required: true })
  githubId!: number;

  @Prop({ required: true })
  number!: number;

  @Prop({ required: true })
  title!: string;

  @Prop()
  body?: string;

  @Prop({ default: 'open' })
  state!: string;

  @Prop({ required: true })
  author!: string;

  @Prop({ type: [String], default: [] })
  labels!: string[];

  @Prop({ type: Date, default: null })
  mergedAt?: Date;

  @Prop({ default: '' })
  mergedBy?: string;

  @Prop({ type: [String], default: [] })
  reviewers!: string[];

  @Prop({ default: 0 })
  commitCount?: number;

  @Prop({
    type: [
      {
        sha: String,
        message: String,
        author: String,
        date: Date,
      },
    ],
    default: [],
  })
  commits!: Array<{
    sha: string;
    message: string;
    author: string;
    date: Date;
  }>;

  @Prop({ default: 0 })
  additions?: number;

  @Prop({ default: 0 })
  deletions?: number;

  @Prop({ default: 0 })
  changedFiles?: number;

  @Prop({ default: '' })
  sourceBranch?: string;

  @Prop({ default: '' })
  targetBranch?: string;

  @Prop({ type: [Number], default: [] })
  linkedIssues!: number[];

  @Prop({ required: true })
  url!: string;

  @Prop({ type: Types.ObjectId, ref: 'Repo', required: true })
  repoId!: Types.ObjectId;
}

export const PullRequestSchema = SchemaFactory.createForClass(PullRequest);
