import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { GithubModule } from './modules/github/github.module.js';
import { SyncModule } from './modules/sync/sync.module.js';
import { SprintModule } from './modules/sprint/sprint.module.js';
import { AiModule } from './modules/ai/ai.module.js';
import { DocumentModule } from './modules/document/document.module.js';
import { PublishModule } from './modules/publish/publish.module.js';
import { RiskModule } from './modules/risk/risk.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { IntegrationModule } from './modules/integration/integration.module.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { UserSettingsModule } from './modules/user-settings/user-settings.module.js';
import { ProjectModule } from './modules/project/project.module.js';
import { ReposController } from './modules/github/repos.controller.js';
import { Repo, RepoSchema } from './schemas/repo.schema.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI', 'mongodb://localhost:27017/sprintforge'),
      }),
    }),
    MongooseModule.forFeature([{ name: Repo.name, schema: RepoSchema }]),
    GithubModule,
    SyncModule,
    SprintModule,
    AiModule,
    DocumentModule,
    PublishModule,
    RiskModule,
    AuthModule,
    IntegrationModule,
    AnalyticsModule,
    UserSettingsModule,
    ProjectModule,
  ],
  controllers: [ReposController],
})
export class AppModule {}
