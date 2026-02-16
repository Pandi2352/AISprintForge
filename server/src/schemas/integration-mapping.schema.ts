import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class IntegrationMapping extends Document {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Integration', index: true })
  integrationId!: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sourceLabel!: string;

  @Prop({ required: true, trim: true })
  sourceType!: string;

  @Prop({ required: true, trim: true })
  sprintForgeType!: string;

  @Prop({ required: true, trim: true })
  description!: string;

  @Prop({ default: false })
  isAutoDetected!: boolean;

  createdAt!: Date;
  updatedAt!: Date;
}

export const IntegrationMappingSchema = SchemaFactory.createForClass(IntegrationMapping);
IntegrationMappingSchema.index({ integrationId: 1, sourceLabel: 1, sourceType: 1 }, { unique: true });
