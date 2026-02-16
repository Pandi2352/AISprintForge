# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────┐
│                  Frontend (React)                │
│  Dashboard / Sprint View / Docs / Settings      │
└──────────────────────┬──────────────────────────┘
                       │ REST API
┌──────────────────────▼──────────────────────────┐
│                  Backend (NestJS)                │
│                                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────┐ │
│  │ GithubModule│  │ SprintModule│  │ AiModule│  │
│  │  - Sync     │  │  - Detect   │  │ - Summary│ │
│  │  - Issues   │  │  - Track    │  │ - Release│ │
│  │  - PRs      │  │  - Score    │  │ - Tech   │ │
│  │  - Commits  │  │  - Risk     │  │ - Risk   │ │
│  └──────┬──────┘  └──────┬──────┘  └────┬────┘ │
│         │                │               │       │
│  ┌──────▼────────────────▼───────────────▼────┐ │
│  │            StorageModule (DB)               │ │
│  │  repos | issues | pull_requests | sprints   │ │
│  │  sync_runs | ai_documents | risk_alerts     │ │
│  └────────────────────────────────────────────┘ │
└──────────────────────┬──────────────────────────┘
                       │
        ┌──────────────▼──────────────┐
        │        GitHub API           │
        │  REST + GraphQL             │
        │  Issues / PRs / Projects    │
        └─────────────────────────────┘
```

## Frontend Structure

```
src/
├── api/            # Axios client + endpoint definitions
├── components/
│   ├── common/     # Button, Input, Loading, Card, Badge
│   ├── layout/     # Header, Footer, Sidebar, RootLayout
│   └── sprint/     # SprintCard, RiskBadge, DocPreview
├── config/         # Environment variables
├── constants/      # Routes, storage keys, labels
├── contexts/       # AuthContext
├── hooks/          # useAuth, useLocalStorage, useSprints
├── lib/            # Formatters, date utils
├── pages/          # Dashboard, Repos, SprintDetail, Documents, Settings
├── routes/         # React Router config
├── services/       # API service functions
├── types/          # TypeScript interfaces
└── utils/          # cn, storage helpers
```

## Backend Modules (NestJS — planned)

| Module | Responsibility |
|--------|---------------|
| `GithubModule` | GitHub API integration, sync issues/PRs/commits |
| `SprintModule` | Sprint detection (labels/projects), tracking, scoring |
| `AiModule` | AI document generation (summary, release notes, tech notes) |
| `StorageModule` | Database access layer |
| `PublishModule` | Write back to GitHub (commits, discussions, comments) |
| `ScheduleModule` | Cron jobs, GitHub Actions integration |

## Database Schema (planned)

| Table | Key Fields |
|-------|-----------|
| `repo` | id, owner, name, fullName, syncedAt |
| `issue` | id, number, title, state, labels, assignees, createdAt, closedAt |
| `pull_request` | id, number, title, mergedAt, author, labels, linkedIssues |
| `sprint` | id, repoId, name, startDate, endDate, status |
| `sprint_item` | id, sprintId, issueId, status (planned/done/carryover) |
| `sync_run` | id, repoId, status, startedAt, endedAt |
| `ai_document` | id, sprintId, type, content, model, tokens, createdAt |
| `risk_alert` | id, sprintId, type, severity, description |

## API Design (planned)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/sync/:owner/:repo` | Trigger GitHub sync |
| GET | `/api/repos` | List connected repos |
| GET | `/api/sprints/:owner/:repo` | List sprints |
| GET | `/api/sprints/:owner/:repo/:sprintId` | Sprint detail |
| POST | `/api/ai/sprint-summary` | Generate sprint summary |
| POST | `/api/ai/release-notes` | Generate release notes |
| POST | `/api/ai/tech-notes` | Generate tech notes |
| GET | `/api/documents/:sprintId` | Get generated documents |
| POST | `/api/publish/:sprintId` | Publish docs to GitHub |
| GET | `/api/risks/:sprintId` | Get risk alerts |
