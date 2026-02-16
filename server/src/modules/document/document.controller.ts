import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AiDocument } from '../../schemas/ai-document.schema.js';

@ApiTags('Documents')
@Controller('documents')
export class DocumentController {
  constructor(@InjectModel(AiDocument.name) private aiDocModel: Model<AiDocument>) {}

  @Get(':sprintId')
  @ApiOperation({ summary: 'Get documents for a sprint' })
  async getBySprint(@Param('sprintId') sprintId: string) {
    const docs = await this.aiDocModel.find({ sprintId }).sort({ createdAt: -1 });
    return { success: true, data: docs, message: 'Documents retrieved' };
  }

  @Get('doc/:docId')
  @ApiOperation({ summary: 'Get a single document by ID' })
  async getById(@Param('docId') docId: string) {
    const doc = await this.aiDocModel.findById(docId);
    return { success: true, data: doc, message: 'Document retrieved' };
  }
}
