import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Repo extends Document {
  @Prop({ required: true })
  owner!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true, unique: true })
  fullName!: string;

  @Prop()
  description?: string;

  @Prop({ required: true })
  url!: string;

  @Prop({ type: Date, default: null })
  syncedAt?: Date;
}

export const RepoSchema = SchemaFactory.createForClass(Repo);
