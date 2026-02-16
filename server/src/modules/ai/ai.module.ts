import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';
import { AiDocument, AiDocumentSchema } from '../../schemas/ai-document.schema.js';
import { Sprint, SprintSchema } from '../../schemas/sprint.schema.js';
import { SprintItem, SprintItemSchema } from '../../schemas/sprint-item.schema.js';
import { Issue, IssueSchema } from '../../schemas/issue.schema.js';
import { PullRequest, PullRequestSchema } from '../../schemas/pull-request.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AiDocument.name, schema: AiDocumentSchema },
      { name: Sprint.name, schema: SprintSchema },
      { name: SprintItem.name, schema: SprintItemSchema },
      { name: Issue.name, schema: IssueSchema },
      { name: PullRequest.name, schema: PullRequestSchema },
    ]),
  ],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
