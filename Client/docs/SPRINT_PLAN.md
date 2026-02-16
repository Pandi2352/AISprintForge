# Sprint Plan - SprintForge AI

> 1 Sprint = 1 Week

---

## Sprint 0 - Setup & Repo Foundations (1-2 days)

**Goal:** Project skeleton ready + GitHub workflows + conventions

### Tasks
- [x] Create mono-repo structure (apps/web, apps/api, packages/shared)
- [x] Setup React frontend with Vite + Tailwind CSS + TypeScript
- [x] Frontend pages: Home, Dashboard, Repos, Documents, Settings, Login, Register
- [x] API layer: endpoints, services (auth, repo, sprint, ai, publish, risk)
- [x] Type definitions for GitHub, Sprint, AI Document, Risk models
- [x] Setup NestJS backend skeleton with all modules
- [x] MongoDB + Mongoose schemas (8 collections)
- [x] All API endpoints wired up (auth, sync, repos, sprints, ai, documents, publish, risks)
- [x] Swagger docs at /api/docs
- [x] CORS + global /api prefix + validation pipe
- [x] Docker Compose for MongoDB
- [x] ESLint + Prettier (NestJS default)
- [ ] GitHub Issue templates (Bug/Feature)
- [ ] Pull Request template
- [ ] CI (GitHub Actions): lint + test + build on PR

### Deliverables
- Repo structure + CI green
- Local dev runs web + api

---

## Sprint 1 - GitHub Data Ingestion (Issues + PRs)

**Goal:** API can read GitHub Issues/PRs for a repo and store normalized data.

### Tasks
- [ ] Create NestJS modules: GithubModule, SyncModule, StorageModule
- [ ] GitHub auth via Personal Access Token (.env)
- [ ] Fetch issues (open/closed)
- [ ] Fetch PRs (merged in date range)
- [ ] Fetch commits for merged PRs
- [ ] DB schema: repo, issue, pull_request, sync_run
- [ ] Endpoints:
  - POST /sync/:owner/:repo
  - GET /repos/:owner/:repo/summary-data?from=&to=

### Acceptance
- Run sync -> issues + PRs saved
- Can query PRs merged between two dates

---

## Sprint 2 - Sprint Model (GitHub Projects / Labels)

**Goal:** Define "Sprint" inside GitHub without Jira.

### Sprint Detection Options
- **A) Labels-based:** sprint-2026-w07 label -> closed issue + merged PR = done
- **B) GitHub Projects-based:** Project v2 with Sprint field + Status field

### Tasks
- [ ] Implement sprint detection (labels or Projects GraphQL)
- [ ] Endpoints:
  - GET /sprints/:owner/:repo/list
  - GET /sprints/:owner/:repo/:sprintId/items
- [ ] Story points via sp:3 labels (optional)

### Acceptance
- Given sprint ID -> returns planned, completed, carry-over items

---

## Sprint 3 - AI: Sprint Summary Generator

**Goal:** Generate stakeholder sprint summary from GitHub data.

### Tasks
- [ ] Add AiModule in NestJS (provider: Gemini)
- [ ] Create prompt templates (.md files)
- [ ] Endpoint: POST /ai/sprint-summary
- [ ] Store outputs: ai_document table
- [ ] Guardrails: no hallucination, use provided data only

### Acceptance
Summary includes: What shipped | Highlights | Bugs fixed | Risks | Next sprint focus

---

## Sprint 4 - AI: Release Notes + Technical Notes

**Goal:** Generate Release Notes + Tech Notes from PR data.

### Tasks
- [ ] Extract PR merge data (title, body, labels, linked issues)
- [ ] Release Notes generator (customer-friendly: Added/Changed/Fixed)
- [ ] Technical Notes generator (developer-focused)
- [ ] Endpoint: POST /ai/release-notes?sprintId=...

### Acceptance
- RELEASE_NOTES_SPRINT_X.md and TECH_NOTES_SPRINT_X.md generated
- No internal noise (e.g. "merge branch main")

---

## Sprint 5 - Write Back to GitHub (Auto-publish)

**Goal:** Publish generated docs back into GitHub.

### Tasks
- [ ] GitHub write APIs: create commit / create discussion
- [ ] Publish flow: generate -> commit -> optional PR
- [ ] Sprint index page: /docs/sprints/README.md
- [ ] Options: Discussion post / Wiki / commit to repo / Issue comment

### Acceptance
- One command publishes sprint docs into GitHub

---

## Sprint 6 - Automation (GitHub Actions + Scheduled Runs)

**Goal:** Zero manual work.

### Tasks
- [ ] GitHub Action: nightly sync + end-of-sprint generate
- [ ] Workflow dispatch inputs: sprintId, from/to dates
- [ ] Caching: skip if docs exist unless forced
- [ ] Failure notifications: open Issue if generation fails

### Acceptance
- Click "Run workflow" -> docs committed automatically

---

## Sprint 7 - Web Dashboard (React)

**Goal:** UI for sprint health + doc generation.

### Pages
- [ ] Repo selection + sprint list
- [ ] Sprint detail: planned vs done, carry-over, merged PRs
- [ ] Generated docs preview
- [ ] Generate button (triggers API + publish)
- [ ] Settings page (GitHub token, AI config)

### Acceptance
- View sprint stats + generate docs from UI

---

## Sprint 8 - Risk Engine

**Goal:** Identify delivery risks.

### Rule-Based Signals
- Too many carry-overs
- Long-running issues (age > N days)
- PRs merged late in sprint
- "Blocked" label count increasing
- No updates in 3+ days on critical issues

### Tasks
- [ ] Risk scoring (0-100)
- [ ] Risk list in dashboard
- [ ] Optional AI: convert signals to human explanation

### Acceptance
- Sprint Health Score + meaningful risk flags

---

## Future Sprints (Roadmap)

- Multi-repo aggregation
- Cross-team analytics
- Confluence / Slack / Teams sync
- AI sprint planning assistant
- Engineering performance dashboard
- Cost-aware AI usage tracking
