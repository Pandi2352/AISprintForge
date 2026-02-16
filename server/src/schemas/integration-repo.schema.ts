import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class IntegrationRepo extends Document {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Integration', index: true })
  integrationId!: Types.ObjectId;

  @Prop({ required: true })
  externalId!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true })
  fullName!: string;

  @Prop({ required: true, default: 'private' })
  visibility!: string;

  @Prop({ default: '' })
  description!: string;

  @Prop({ default: 0 })
  stars!: number;

  @Prop({ type: [String], default: [] })
  selectedLabels!: string[];

  @Prop({ default: true })
  isActive!: boolean;

  @Prop({ type: Date, default: null })
  lastSyncAt?: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export const IntegrationRepoSchema = SchemaFactory.createForClass(IntegrationRepo);
IntegrationRepoSchema.index({ integrationId: 1, fullName: 1 }, { unique: true });
