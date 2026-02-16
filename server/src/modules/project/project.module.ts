import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ProjectController } from './project.controller.js';
import { ProjectService } from './project.service.js';
import { Repo, RepoSchema } from '../../schemas/repo.schema.js';
import { Issue, IssueSchema } from '../../schemas/issue.schema.js';
import { PullRequest, PullRequestSchema } from '../../schemas/pull-request.schema.js';
import { Milestone, MilestoneSchema } from '../../schemas/milestone.schema.js';
import { User, UserSchema } from '../../schemas/user.schema.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Repo.name, schema: RepoSchema },
      { name: Issue.name, schema: IssueSchema },
      { name: PullRequest.name, schema: PullRequestSchema },
      { name: Milestone.name, schema: MilestoneSchema },
      { name: User.name, schema: UserSchema },
    ]),
    AuthModule,
  ],
  controllers: [ProjectController],
  providers: [ProjectService],
  exports: [ProjectService],
})
export class ProjectModule {}
