# SprintForge AI

> Turn GitHub activity into intelligent sprint intelligence and living documentation.

## What is SprintForge AI?

SprintForge AI is a GitHub-native AI agent that automatically transforms sprint activity — issues, pull requests, commits, and project boards — into structured insights, release documentation, risk indicators, and stakeholder-ready summaries.

## Core Problem

- Sprint reporting is manual and repetitive
- Release notes are rushed or incomplete
- Technical documentation becomes outdated
- Delivery risks are detected too late
- Developers lose focus due to reporting overhead

## How It Works

```
GitHub Issues + PRs + Projects
            |
  Sprint Detection Engine
            |
   AI Processing Layer
            |
   Structured Outputs:
   - Sprint Summary
   - Release Notes
   - Technical Notes
   - Risk Alerts
            |
  Published Back to GitHub
```

## Core Capabilities

### 1. Sprint Intelligence Engine
- Detects sprint items using labels or GitHub Projects
- Tracks planned vs completed work
- Identifies carry-over items
- Calculates sprint completion ratio

### 2. Automatic Sprint Summary
Generates stakeholder-friendly summary:
- Features delivered
- Bugs resolved
- Technical highlights
- Blockers encountered
- Focus for next sprint

### 3. Automated Release Notes
From merged PRs generates: Added / Changed / Fixed / Security

### 4. Developer Technical Notes
- Architecture changes
- API updates
- Refactoring summaries
- Breaking changes
- Dependency updates

### 5. Risk Detection Engine
Analyzes: long-running issues, blocked items, high carry-over, late merges, inactive tickets.
Generates: Sprint Health Score + Risk explanations.

### 6. Auto-Publish to GitHub
- Commit docs to `/docs/sprints`
- Create GitHub Discussions
- Update Sprint Tracking Issues

## Target Users

| Role | Value |
|------|-------|
| Developers | No manual release note writing, auto-generated docs |
| Tech Leads | Sprint health visibility, risk awareness |
| Engineering Managers | Stakeholder-ready reports, delivery insights |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + Vite + Tailwind CSS + TypeScript |
| Backend | NestJS (planned) |
| Database | SQLite (dev) -> Postgres (prod) |
| AI | Gemini / OpenAI |
| Automation | GitHub Actions |
| API | GitHub REST + GraphQL |

## Key Differentiator

- GitHub-native (no Jira required)
- Lightweight and fully automatable
- AI-enhanced but data-structured
- Documentation-first approach
- Cost-efficient
