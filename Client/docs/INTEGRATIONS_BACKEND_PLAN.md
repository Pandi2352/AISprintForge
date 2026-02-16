# Integrations Backend Plan

This document outlines the backend implementation plan for the Integration Hub and Data Source Configuration system.

---

## 1. Database Schemas (Mongoose)

### Integration

Stores each configured integration per user/org.

| Field | Type | Description |
|-------|------|-------------|
| _id | ObjectId | Auto-generated |
| userId | ObjectId (ref: User) | Owner of the integration |
| provider | String (enum) | `github`, `jira`, `slack`, `teams`, `confluence`, `gitlab`, `trello`, `notion` |
| status | String (enum) | `connected`, `not-connected`, `re-auth-required`, `syncing`, `error` |
| displayName | String | e.g. "GitHub - Acme Corp" |
| accessToken | String (encrypted) | OAuth access token |
| refreshToken | String (encrypted) | OAuth refresh token |
| tokenExpiresAt | Date | Token expiration timestamp |
| scopes | [String] | Granted OAuth scopes |
| metadata | Mixed | Provider-specific config (org name, base URL, etc.) |
| connectedAt | Date | First connection timestamp |
| lastSyncAt | Date | Last successful sync |
| createdAt | Date | Auto timestamp |
| updatedAt | Date | Auto timestamp |

### IntegrationMapping

Stores field mappings between source and SprintForge concepts.

| Field | Type | Description |
|-------|------|-------------|
| _id | ObjectId | Auto-generated |
| integrationId | ObjectId (ref: Integration) | Parent integration |
| sourceLabel | String | e.g. "Label: 'Bug'" |
| sourceType | String | e.g. "repository/labels", "project/fields" |
| sprintForgeType | String | e.g. "Type: Defect", "Status: Doing" |
| description | String | Auto-generated mapping description |
| isAutoDetected | Boolean | Whether AI auto-detected this mapping |
| createdAt | Date | Auto timestamp |

### IntegrationRepo

Tracks which repositories are selected for an integration.

| Field | Type | Description |
|-------|------|-------------|
| _id | ObjectId | Auto-generated |
| integrationId | ObjectId (ref: Integration) | Parent integration |
| externalId | String | GitHub repo ID or Jira project key |
| name | String | Repository/project name |
| fullName | String | e.g. "acme-corp/dashboard" |
| visibility | String (enum) | `public`, `private` |
| selectedLabels | [String] | Labels to watch during sync |
| isActive | Boolean | Whether sync is enabled |
| lastSyncAt | Date | Last sync for this repo |

### SyncSchedule

Configurable sync schedule per integration.

| Field | Type | Description |
|-------|------|-------------|
| _id | ObjectId | Auto-generated |
| integrationId | ObjectId (ref: Integration) | Parent integration |
| frequency | String (enum) | `realtime`, `hourly`, `daily`, `weekly`, `manual` |
| cronExpression | String | Cron string for custom schedules |
| timeOfDay | String | e.g. "02:00" for daily sync |
| timezone | String | e.g. "America/New_York" |
| isEnabled | Boolean | Whether schedule is active |
| nextRunAt | Date | Next scheduled execution |

---

## 2. API Endpoints

### Integrations CRUD

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/integrations` | List all integrations for current user |
| GET | `/api/integrations/:id` | Get single integration detail |
| POST | `/api/integrations` | Create new integration (start setup) |
| PATCH | `/api/integrations/:id` | Update integration config |
| DELETE | `/api/integrations/:id` | Remove integration and all related data |
| GET | `/api/integrations/health` | Get integration health summary (connected count, statuses) |

### OAuth Flow

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/integrations/auth/:provider` | Initiate OAuth redirect (GitHub, Jira, etc.) |
| GET | `/api/integrations/auth/:provider/callback` | OAuth callback — exchange code for tokens |
| POST | `/api/integrations/:id/refresh-token` | Manually refresh expired OAuth token |
| POST | `/api/integrations/:id/disconnect` | Revoke token and set status to not-connected |

### Source Selection (Repos/Projects)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/integrations/:id/orgs` | List organizations for the connected account |
| GET | `/api/integrations/:id/repos` | List repositories for an org (with search/filter) |
| POST | `/api/integrations/:id/repos` | Save selected repos for this integration |
| GET | `/api/integrations/:id/repos/selected` | Get currently selected repos |
| PATCH | `/api/integrations/:id/repos/:repoId` | Update repo-specific settings (labels, active state) |

### Field Mapping

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/integrations/:id/mappings` | Get all field mappings |
| POST | `/api/integrations/:id/mappings/auto-detect` | AI auto-detect mappings from source labels |
| POST | `/api/integrations/:id/mappings` | Create manual mapping |
| PATCH | `/api/integrations/:id/mappings/:mappingId` | Update a mapping |
| DELETE | `/api/integrations/:id/mappings/:mappingId` | Delete a mapping |
| GET | `/api/integrations/:id/labels` | Fetch labels from source (GitHub labels scan) |

### Sync

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/integrations/:id/sync` | Trigger immediate sync |
| GET | `/api/integrations/:id/sync/status` | Get current sync status |
| GET | `/api/integrations/:id/sync/history` | Get sync run history |
| PUT | `/api/integrations/:id/sync/schedule` | Set/update sync schedule |
| GET | `/api/integrations/:id/sync/schedule` | Get current schedule |

---

## 3. NestJS Module Structure

```
src/modules/integration/
  integration.module.ts          # Module definition
  integration.controller.ts      # CRUD + health endpoints
  integration.service.ts         # Core business logic
  integration-auth.controller.ts # OAuth flow endpoints
  integration-auth.service.ts    # OAuth token management
  integration-repo.controller.ts # Repo selection endpoints
  integration-repo.service.ts    # Repo listing and selection
  integration-mapping.controller.ts  # Field mapping endpoints
  integration-mapping.service.ts     # Mapping logic + auto-detect
  integration-sync.controller.ts     # Sync trigger + schedule
  integration-sync.service.ts        # Sync orchestration
  dto/
    create-integration.dto.ts
    update-integration.dto.ts
    select-repos.dto.ts
    create-mapping.dto.ts
    update-schedule.dto.ts
  schemas/
    integration.schema.ts
    integration-mapping.schema.ts
    integration-repo.schema.ts
    sync-schedule.schema.ts

src/modules/oauth/
  oauth.module.ts
  oauth.service.ts            # Generic OAuth2 flow handler
  providers/
    github-oauth.provider.ts  # GitHub-specific OAuth config
    jira-oauth.provider.ts    # Jira/Atlassian OAuth config
    gitlab-oauth.provider.ts  # GitLab OAuth config
    slack-oauth.provider.ts   # Slack OAuth config
```

---

## 4. Environment Variables

```env
# OAuth - GitHub
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=http://localhost:8000/api/integrations/auth/github/callback

# OAuth - Jira/Atlassian
JIRA_CLIENT_ID=
JIRA_CLIENT_SECRET=
JIRA_CALLBACK_URL=http://localhost:8000/api/integrations/auth/jira/callback

# OAuth - GitLab
GITLAB_CLIENT_ID=
GITLAB_CLIENT_SECRET=
GITLAB_CALLBACK_URL=http://localhost:8000/api/integrations/auth/gitlab/callback

# OAuth - Slack
SLACK_CLIENT_ID=
SLACK_CLIENT_SECRET=
SLACK_CALLBACK_URL=http://localhost:8000/api/integrations/auth/slack/callback

# Encryption key for stored tokens
TOKEN_ENCRYPTION_KEY=

# Sync scheduler
SYNC_DEFAULT_CRON=0 2 * * *
```

---

## 5. Implementation Plan

### Phase 1: Foundation (Core CRUD + GitHub OAuth)

**Tasks:**
- [ ] Create Mongoose schemas: Integration, IntegrationMapping, IntegrationRepo, SyncSchedule
- [ ] Create IntegrationModule with controller + service
- [ ] Implement CRUD endpoints (list, get, create, update, delete)
- [ ] Implement `/health` endpoint
- [ ] Create OAuthModule with generic OAuth2 flow
- [ ] Implement GitHub OAuth provider (authorize URL, token exchange, refresh)
- [ ] Store encrypted tokens in DB
- [ ] Add auth guards to protect integration endpoints

### Phase 2: Source Selection + Repo Management

**Tasks:**
- [ ] Implement `/orgs` endpoint — list GitHub orgs for connected account
- [ ] Implement `/repos` endpoint — list repos with pagination and search
- [ ] Implement repo selection save/update endpoints
- [ ] Add label fetching from GitHub API (GET `/repos/:owner/:repo/labels`)
- [ ] Implement repo-specific label configuration
- [ ] Wire up to existing GithubModule for API calls

### Phase 3: Field Mapping + Auto-Detection

**Tasks:**
- [ ] Implement manual mapping CRUD endpoints
- [ ] Build auto-detect service: scan GitHub labels/project fields and suggest mappings
- [ ] Map common patterns: "bug" -> Defect, "in progress" -> Doing, "feature" -> Enhancement
- [ ] Implement label rescan endpoint (refresh from source)
- [ ] Add validation rules for mapping conflicts

### Phase 4: Sync Engine + Scheduling

**Tasks:**
- [ ] Implement on-demand sync trigger endpoint
- [ ] Build sync orchestrator: iterate selected repos, apply mappings, upsert data
- [ ] Create sync run tracking (status, items processed, errors)
- [ ] Implement sync schedule CRUD
- [ ] Add cron-based scheduler using `@nestjs/schedule`
- [ ] Implement sync history with pagination
- [ ] Add webhook listener for real-time GitHub events (optional)

### Phase 5: Additional Providers

**Tasks:**
- [ ] Jira OAuth provider + repo (project) listing
- [ ] GitLab OAuth provider + repo listing
- [ ] Slack OAuth provider + channel selection
- [ ] Abstract provider interface for consistent behavior
- [ ] Provider-specific field mapping rules

---

## 6. Frontend-Backend Mapping

| Frontend Step | API Calls |
|---------------|-----------|
| **Step 1: Auth** | `GET /integrations/auth/:provider` (redirect) -> callback stores token -> `POST /integrations` |
| **Step 2: Source** | `GET /integrations/:id/orgs` -> `GET /integrations/:id/repos` -> `POST /integrations/:id/repos` |
| **Step 3: Mapping** | `POST /integrations/:id/mappings/auto-detect` -> `GET /integrations/:id/mappings` -> manual CRUD |
| **Step 4: Finalize** | `PUT /integrations/:id/sync/schedule` -> `POST /integrations/:id/sync` (first sync) |
| **Hub page** | `GET /integrations` + `GET /integrations/health` |

---

## 7. Security Considerations

- OAuth tokens encrypted at rest using AES-256-GCM
- Token refresh handled transparently on 401 responses
- Scopes limited to read-only by default (configurable per integration)
- Rate limiting on OAuth callback to prevent abuse
- Webhook signatures verified (GitHub: HMAC-SHA256)
- Integration data isolated per user/org with ownership checks
