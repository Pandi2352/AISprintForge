import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PublishController } from './publish.controller.js';
import { PublishService } from './publish.service.js';
import { AiDocument, AiDocumentSchema } from '../../schemas/ai-document.schema.js';
import { Sprint, SprintSchema } from '../../schemas/sprint.schema.js';
import { Repo, RepoSchema } from '../../schemas/repo.schema.js';
import { Integration, IntegrationSchema } from '../../schemas/integration.schema.js';
import { IntegrationRepo, IntegrationRepoSchema } from '../../schemas/integration-repo.schema.js';
import { User, UserSchema } from '../../schemas/user.schema.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AiDocument.name, schema: AiDocumentSchema },
      { name: Sprint.name, schema: SprintSchema },
      { name: Repo.name, schema: RepoSchema },
      { name: Integration.name, schema: IntegrationSchema },
      { name: IntegrationRepo.name, schema: IntegrationRepoSchema },
      { name: User.name, schema: UserSchema },
    ]),
    AuthModule,
  ],
  controllers: [PublishController],
  providers: [PublishService],
  exports: [PublishService],
})
export class PublishModule {}
