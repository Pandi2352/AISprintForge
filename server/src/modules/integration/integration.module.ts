import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { IntegrationController } from './integration.controller.js';
import { IntegrationService } from './integration.service.js';
import { Integration, IntegrationSchema } from '../../schemas/integration.schema.js';
import { IntegrationRepo, IntegrationRepoSchema } from '../../schemas/integration-repo.schema.js';
import { IntegrationMapping, IntegrationMappingSchema } from '../../schemas/integration-mapping.schema.js';
import { SyncSchedule, SyncScheduleSchema } from '../../schemas/sync-schedule.schema.js';
import { IntegrationSyncRun, IntegrationSyncRunSchema } from '../../schemas/integration-sync-run.schema.js';
import { GithubModule } from '../github/github.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { SyncModule } from '../sync/sync.module.js';
import { AiModule } from '../ai/ai.module.js';
import { PublishModule } from '../publish/publish.module.js';
import { Sprint, SprintSchema } from '../../schemas/sprint.schema.js';
import { Repo, RepoSchema } from '../../schemas/repo.schema.js';
import { User, UserSchema } from '../../schemas/user.schema.js';
import { IntegrationSchedulerService } from './integration-scheduler.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Integration.name, schema: IntegrationSchema },
      { name: IntegrationRepo.name, schema: IntegrationRepoSchema },
      { name: IntegrationMapping.name, schema: IntegrationMappingSchema },
      { name: SyncSchedule.name, schema: SyncScheduleSchema },
      { name: IntegrationSyncRun.name, schema: IntegrationSyncRunSchema },
      { name: Sprint.name, schema: SprintSchema },
      { name: Repo.name, schema: RepoSchema },
      { name: User.name, schema: UserSchema },
    ]),
    GithubModule,
    AuthModule,
    SyncModule,
    AiModule,
    PublishModule,
  ],
  controllers: [IntegrationController],
  providers: [IntegrationService, IntegrationSchedulerService],
  exports: [IntegrationService, IntegrationSchedulerService],
})
export class IntegrationModule {}
