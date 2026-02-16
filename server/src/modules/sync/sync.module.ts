import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SyncController } from './sync.controller.js';
import { SyncService } from './sync.service.js';
import { GithubModule } from '../github/github.module.js';
import { Repo, RepoSchema } from '../../schemas/repo.schema.js';
import { Issue, IssueSchema } from '../../schemas/issue.schema.js';
import { PullRequest, PullRequestSchema } from '../../schemas/pull-request.schema.js';
import { SyncRun, SyncRunSchema } from '../../schemas/sync-run.schema.js';
import { Sprint, SprintSchema } from '../../schemas/sprint.schema.js';
import { SprintItem, SprintItemSchema } from '../../schemas/sprint-item.schema.js';
import { Milestone, MilestoneSchema } from '../../schemas/milestone.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Repo.name, schema: RepoSchema },
      { name: Issue.name, schema: IssueSchema },
      { name: PullRequest.name, schema: PullRequestSchema },
      { name: SyncRun.name, schema: SyncRunSchema },
      { name: Sprint.name, schema: SprintSchema },
      { name: SprintItem.name, schema: SprintItemSchema },
      { name: Milestone.name, schema: MilestoneSchema },
    ]),
    GithubModule,
  ],
  controllers: [SyncController],
  providers: [SyncService],
  exports: [SyncService],
})
export class SyncModule {}
