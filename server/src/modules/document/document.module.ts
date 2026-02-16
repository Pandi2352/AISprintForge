import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DocumentController } from './document.controller.js';
import { AiDocument, AiDocumentSchema } from '../../schemas/ai-document.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: AiDocument.name, schema: AiDocumentSchema }]),
  ],
  controllers: [DocumentController],
})
export class DocumentModule {}
