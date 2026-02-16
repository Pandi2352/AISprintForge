import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SprintController } from './sprint.controller.js';
import { SprintService } from './sprint.service.js';
import { Sprint, SprintSchema } from '../../schemas/sprint.schema.js';
import { SprintItem, SprintItemSchema } from '../../schemas/sprint-item.schema.js';
import { Issue, IssueSchema } from '../../schemas/issue.schema.js';
import { PullRequest, PullRequestSchema } from '../../schemas/pull-request.schema.js';
import { RiskAlert, RiskAlertSchema } from '../../schemas/risk-alert.schema.js';
import { Repo, RepoSchema } from '../../schemas/repo.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Sprint.name, schema: SprintSchema },
      { name: SprintItem.name, schema: SprintItemSchema },
      { name: Issue.name, schema: IssueSchema },
      { name: PullRequest.name, schema: PullRequestSchema },
      { name: RiskAlert.name, schema: RiskAlertSchema },
      { name: Repo.name, schema: RepoSchema },
    ]),
  ],
  controllers: [SprintController],
  providers: [SprintService],
  exports: [SprintService],
})
export class SprintModule {}
