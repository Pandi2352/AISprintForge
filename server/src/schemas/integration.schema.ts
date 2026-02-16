import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export const integrationProviders = [
  'github',
  'jira',
  'gitlab',
  'slack',
  'teams',
  'confluence',
  'trello',
  'notion',
] as const;

export const integrationStatuses = [
  'connected',
  'not-connected',
  're-auth-required',
  'syncing',
  'error',
] as const;

export type IntegrationProvider = (typeof integrationProviders)[number];
export type IntegrationStatus = (typeof integrationStatuses)[number];

@Schema({ timestamps: true })
export class Integration extends Document {
  @Prop({ required: true, default: 'demo-user', index: true })
  userId!: string;

  @Prop({ required: true, enum: integrationProviders, index: true })
  provider!: IntegrationProvider;

  @Prop({ required: true, enum: integrationStatuses, default: 'not-connected' })
  status!: IntegrationStatus;

  @Prop({ required: true })
  displayName!: string;

  @Prop()
  accessToken?: string;

  @Prop()
  refreshToken?: string;

  @Prop({ type: Date, default: null })
  tokenExpiresAt?: Date | null;

  @Prop({ type: [String], default: [] })
  scopes!: string[];

  @Prop({ type: Object, default: {} })
  metadata!: Record<string, unknown>;

  @Prop({ type: Date, default: null })
  connectedAt?: Date | null;

  @Prop({ type: Date, default: null })
  lastSyncAt?: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const IntegrationSchema = SchemaFactory.createForClass(Integration);
IntegrationSchema.index({ userId: 1, provider: 1 });
