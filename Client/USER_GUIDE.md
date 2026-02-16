# SprintForge AI — User Guide

Your complete guide to using SprintForge AI for sprint intelligence, automated documentation, risk detection, and reporting.

---

## Table of Contents

1. [Getting Started](#1-getting-started)
2. [Creating Your Account](#2-creating-your-account)
3. [Connecting Your First Integration](#3-connecting-your-first-integration)
4. [Selecting a Project](#4-selecting-a-project)
5. [Understanding the Dashboard](#5-understanding-the-dashboard)
6. [Viewing Sprint Details](#6-viewing-sprint-details)
7. [Generating AI Documents](#7-generating-ai-documents)
8. [Publishing Documents to GitHub](#8-publishing-documents-to-github)
9. [Reports & Analytics](#9-reports--analytics)
10. [Managing Settings](#10-managing-settings)
11. [Key Concepts](#11-key-concepts)
12. [FAQ & Troubleshooting](#12-faq--troubleshooting)

---

## 1. Getting Started

### What is SprintForge AI?

SprintForge AI connects to your GitHub (or Jira/GitLab) repositories, automatically syncs issues, pull requests, and commit activity, then uses AI to generate sprint summaries, release notes, and technical documentation. It also detects delivery risks and provides analytics across your sprints.

### What You Need

| Requirement | Details |
|-------------|---------|
| Browser | Any modern browser (Chrome, Firefox, Edge, Safari) |
| GitHub Account | With at least one repository containing issues and PRs |
| GitHub Token | Personal Access Token with `repo` scope |
| Backend Running | SprintForge API server at `http://localhost:8000` |
| Frontend Running | SprintForge UI at `http://localhost:5173` |

### Quick Start (5 minutes)

1. **Register** an account at `/register`
2. **Connect GitHub** at `/integrations` → GitHub → enter your PAT
3. **Select repositories** in Step 2 of the wizard
4. **Configure mappings** in Step 3 (auto-detected)
5. **Trigger first sync** in Step 4
6. **Select your project** at `/integrated-repos`
7. **Open Dashboard** — your sprint data is ready

---

## 2. Creating Your Account

### Register

1. Navigate to the app (`http://localhost:5173`)
2. Click **"Get Started"** on the landing page, or go directly to `/register`
3. Fill in:
   - **Name** — your display name
   - **Email** — used for login
   - **Password** — your chosen password
4. Click **"Create Account"**
5. You are automatically logged in and taken to the Dashboard

### Login

1. Go to `/login`
2. Enter your email and password
3. Click **"Sign In"**
4. You are taken to the Dashboard (or back to the page you were trying to access)

### Logout

Click **"Sign Out"** in the top-right corner of the header. You will be redirected to the login page. All protected pages require authentication — if you try to access them while logged out, you will be redirected to login first.

---

## 3. Connecting Your First Integration

SprintForge works by connecting to your source code and project management tools. The integration setup is a 4-step wizard.

### Step 1: Authentication

1. Go to **Integrations** from the header nav
2. Click on the **GitHub** card (or Jira/GitLab)
3. You land on the integration setup wizard at **Step 1: Authentication**

**For GitHub:**
- Enter a **Connection Name** (e.g., "My GitHub - Work")
- Paste your **Personal Access Token**
  - Generate one at GitHub → Settings → Developer settings → Personal access tokens
  - Required scopes: `repo` (full repository access)
- Click to save the credential
- SprintForge validates the token and shows your account info

**For Jira Cloud:**
- Enter your **Jira Cloud Base URL** (e.g., `https://yourteam.atlassian.net`)
- Enter your **Jira Account Email**
- Enter your **API Token** (generate at id.atlassian.com/manage-profile/security/api-tokens)

**For GitLab:**
- Enter your **GitLab Base URL** (defaults to `https://gitlab.com`)
- Enter your **Personal Access Token**

Click **"Continue"** to proceed.

### Step 2: Source Selection

This step lets you choose which repositories/projects SprintForge should track.

1. **Left panel** — shows your organizations and personal account
   - Click an organization to filter repos
2. **Right panel** — shows repositories for the selected org
   - Use the **search bar** to find specific repos
   - **Check the box** next to repos you want to track
   - Use **"Select All"** / **"Deselect All"** for bulk selection
   - Navigate pages with **Prev** / **Next** buttons

3. **Sync Settings** (optional)
   - Add default labels to watch (e.g., `bug`, `feature`, `sprint`)
   - These labels help SprintForge categorize your issues

4. Click **"Continue"** when done selecting

### Step 3: Field Mapping

SprintForge auto-detects how your GitHub labels map to sprint concepts. This step lets you review and customize.

| Your Label | SprintForge Concept | Meaning |
|------------|-------------------|---------|
| `bug` | Type: Defect | Issue is a bug/defect |
| `enhancement` | Type: Enhancement | Issue is a feature/improvement |
| `in-progress` | Status: Doing | Issue is being worked on |
| `done` | Status: Done | Issue is complete |
| `blocked` | Status: Blocked | Issue is blocked |

- Click **"Rescan Sources"** to re-detect mappings
- Change mappings using the dropdown in each row
- Delete mappings you don't need
- Add custom mappings using the form at the bottom
- Click **"Save and Continue"**

### Step 4: Finalize & Sync

This is where you configure sync scheduling and trigger your first data sync.

**Sync Schedule Options:**
| Frequency | Description |
|-----------|-------------|
| Manual | Sync only when you click the button |
| Hourly | Every hour |
| Daily | Once per day at a set time |
| Weekly | Once per week |
| Realtime | As close to real-time as possible |

1. Choose your **frequency**
2. Set the **time of day** and **timezone** (for daily/weekly)
3. Check **"Enable schedule"** to activate
4. Click **"Save Schedule & Start First Sync"**

The first sync pulls all your issues, PRs, and sprint data from GitHub. This may take a moment depending on repository size. You can see the sync status and any errors right on this page.

---

## 4. Selecting a Project

After connecting an integration and syncing, you need to select which project to work with.

### From Integrated Repos

1. Go to **Repos** in the header nav (navigates to `/integrated-repos`)
2. You see all your selected projects grouped by integration connection
3. **Click a project row** to select it (radio button highlights)
4. Click **"Use Selected Project"**
5. A toast notification confirms your selection
6. You are taken to the Documents page

The selected project is stored in your browser and used across Dashboard, Documents, and Reports pages.

### Changing Your Project

- Go to **Repos** and select a different project
- Or go to **Settings** → click **"Clear Selected Project"** → then select a new one

---

## 5. Understanding the Dashboard

The Dashboard (`/dashboard`) gives you a bird's-eye view of your project's sprint health.

### Sidebar Navigation

The left sidebar provides quick navigation:
- **Overview** — the main dashboard (default)
- **Sprints** — links to Repos page
- **Risks** — links to Reports
- **Activity** — links to Reports

Click the **chevron** to collapse/expand the sidebar.

### Stats Cards (Top Row)

| Card | What It Shows |
|------|--------------|
| Total Sprints | Number of sprints found for your project |
| Avg Health | Average health score across recent sprints (0-100) |
| Items Delivered | Total completed items across recent sprints |
| Active Risks | Number of risk alerts in the latest sprint |

### Velocity Chart

An **area chart** showing your **completion rate** (percentage of items done) over the last 10 sprints. Helps you track whether your team is delivering more or less over time.

- **X-axis:** Sprint names
- **Y-axis:** Completion rate (0-100%)
- **Hover** over data points for exact values

### Health Trend Chart

A **dual-axis line chart** showing:
- **Green line** — Health score (left axis, 0-100)
- **Red line** — Risk count (right axis)

This helps you spot sprints where health dropped and risks spiked.

### Risk Distribution Pie

A **donut chart** showing risk types in the latest sprint:
- High Carryover (red)
- Long-running Issues (orange)
- Late Merges (yellow)
- Blocked Items (purple)
- Inactive Issues (gray)

### Activity Feed

Shows recent sprint activity — sprint names, items completed, and health scores.

### Quick Actions

Shortcut buttons to:
- **Generate Docs** → Documents page
- **Select Project** → Integrated Repos
- **View Reports** → Reports page
- **Integrations** → Integration management

---

## 6. Viewing Sprint Details

The Sprint Detail page (`/sprints/:owner/:repo/:sprintId`) shows everything about a single sprint.

### How to Get There

- From the **Repos** page → click the health/risk badges on any repository
- From the **Sprint Detail** → click "Generate Docs" quick action → Documents page links back

### What You See

#### Health Score Gauge
A circular gauge showing the sprint's health score (0-100):
- **Green (80-100):** Healthy sprint
- **Yellow (60-79):** Some concerns
- **Red (0-59):** Needs attention

The score is calculated from:
- **Delivery rate** — what percentage of items were completed (up to 30 point penalty)
- **Risk severity** — each risk deducts points (low=4, medium=9, high=16, critical=26)

#### Stats Cards
Four cards showing: **Total Items**, **Done** (green), **Carryover** (amber), **Risks** (red)

#### Sprint Items Table
A filterable table of all work items in the sprint:
- Click **All / Planned / Done / Carryover** buttons to filter
- Each row shows: issue number, title, status badge, labels, assignees
- Status colors: Blue=Planned, Green=Done, Amber=Carryover

#### Risk Alerts
Cards showing detected risks, sorted by severity:
- **Critical** — red border, shield icon
- **High** — orange border, triangle icon
- **Medium** — yellow border, circle icon
- **Low** — blue border, info icon

Each card describes the risk (e.g., "3 carry-over items (25%) detected for Sprint 12")

**Risk types SprintForge detects:**
| Risk Type | Trigger |
|-----------|---------|
| High Carryover | Items not completed in the sprint |
| Long-running Issues | Open issues older than 14 days |
| Late Merge | PRs merged after the sprint end date |
| Blocked Items | Items with "blocked" or "blocker" labels |
| Inactive Issues | Open issues with no updates for 14+ days |

#### Merged Pull Requests
List of all PRs merged during the sprint:
- Shows PR number, title, author, merge date
- **Late** badge (amber with clock icon) on PRs merged after sprint end
- Click the title to open the PR on GitHub

#### Quick Actions
- **Generate Docs** — go to Documents page with this sprint pre-selected
- **View in GitHub** — open the repository on GitHub

---

## 7. Generating AI Documents

The Documents page (`/documents`) is where you generate AI-powered sprint documentation.

### Prerequisites
- A project must be selected (via Integrated Repos)
- At least one sync must have completed (so sprint data exists)

### Selecting a Sprint

1. Use the **dropdown** to pick from available sprints
2. Or enter a **Sprint ID** manually (24-character ID)
3. Click **"Reload"** to refresh documents for the selected sprint

### Document Types

| Type | What It Generates |
|------|------------------|
| **Sprint Summary** | A narrative summary of what happened in the sprint — items completed, key achievements, and status overview |
| **Release Notes** | User-facing changelog suitable for sharing with stakeholders, highlighting features, fixes, and improvements |
| **Technical Notes** | Developer-focused notes covering technical changes, architecture decisions, and implementation details |

### Generating a Document

1. Click **"Generate"** next to the document type
2. Wait for the AI to process (you'll see a loading state)
3. The generated content appears with metadata:
   - **Generated at** — timestamp
   - **AI Model** — which model was used
   - **Tokens** — how many tokens were consumed
   - **Latency** — generation time in milliseconds

### Regenerating

If you want a fresh version, click **"Regenerate"**. This creates a new document replacing the previous one.

---

## 8. Publishing Documents to GitHub

After generating documents, you can publish them back to your GitHub repository.

### Publish Targets

| Target | What It Does |
|--------|-------------|
| **Repo Commit** | Creates or updates a markdown file in your repository |
| **Issue Comment** | Posts the documents as a comment on a GitHub issue |

### Publishing as a Commit

1. Select **"Repo Commit"** as the publish target
2. Configure:
   - **Branch** — defaults to `main` (change if needed)
   - **File Path** — defaults to `docs/sprintforge/{sprintId}.md`
3. Click **"Publish"**
4. On success, a clickable URL appears linking to the committed file

### Publishing as an Issue Comment

1. Select **"Issue Comment"** as the publish target
2. Enter the **Issue Number** (e.g., `42`)
3. Click **"Publish"**
4. On success, a clickable URL appears linking to the comment

### Published Content Format

The published markdown includes:
- Sprint name, ID, status, and date window
- Each generated document as a section (Sprint Summary, Release Notes, Tech Notes)
- Generation metadata (model, timestamp)

> **Note:** Publishing is currently only available for GitHub projects. Jira and GitLab publish support is planned for future releases.

---

## 9. Reports & Analytics

The Reports page (`/reports`) provides deep analytics across all your sprints.

### Sprint Comparison Table

A sortable table comparing all sprints side by side:

| Column | Description |
|--------|-------------|
| Sprint | Sprint name |
| Dates | Start — End date range |
| Items | Completed/Total (with carryover count) |
| Completion | Completion rate as percentage |
| Velocity | Items completed per day |
| Health | Health score (color-coded) |
| Risks | Risk count (color-coded) |

**Click any column header** to sort ascending/descending.

**Color coding:**
- Health: Green (≥80), Yellow (60-79), Red (<60)
- Risks: Green (0), Yellow (1-2), Red (3+)

### Velocity Trend Chart

A dual-axis line chart showing:
- **Blue line:** Velocity (items/day)
- **Green line:** Completion rate (%)

Helps you understand how fast and how completely your team delivers.

### Risk Analysis

Two charts side by side:
- **Pie chart (By Type):** Shows the distribution of risk types across all recent sprints
- **Bar chart (Frequency Over Time):** Shows how many risks occurred in each sprint

### Team Workload Distribution

A horizontal stacked bar chart showing per assignee:
- **Green:** Completed items
- **Yellow:** Carryover items

Helps identify workload imbalance and which team members have the most carryover.

### Exporting to CSV

1. Click **"Export CSV"** in the top-right corner
2. A file downloads named `sprint-report-{timestamp}.csv`
3. The CSV contains all sprint comparison data:
   - Sprint name, dates, status
   - Total items, completed, carryover
   - Completion rate, velocity, health score, risk count

Import this into Excel, Google Sheets, or any BI tool for further analysis.

---

## 10. Managing Settings

The Settings page (`/settings`) shows your account info and project context.

### Account Information

Displays your **name** and **email** as registered.

### Selected Project Context

Shows the currently active project:
- **Provider** (e.g., GitHub)
- **Project** (e.g., `myorg/myrepo`)
- **Selected at** (timestamp)

### Actions

| Action | What It Does |
|--------|-------------|
| **Choose Project** | Goes to Integrated Repos to select a different project |
| **Clear Selected Project** | Removes the current project selection (with confirmation) |

After clearing, the Dashboard, Documents, and Reports pages will show an empty/warning state until you select a new project.

---

## 11. Key Concepts

### Sprints

SprintForge detects sprints from your GitHub milestones or issue patterns. Each sprint has:
- **Name** — the sprint identifier
- **Start/End Date** — the sprint window
- **Status** — Planned, Active, or Completed
- **Items** — issues assigned to the sprint

### Sprint Items

Individual work items (issues) within a sprint. Each has a status:
- **Planned** — assigned to sprint, not yet completed
- **Done** — completed within the sprint
- **Carryover** — not completed, carried over to next sprint

### Health Score

A 0-100 score measuring sprint health:
- **Starts at 100**
- **Delivery penalty** (0-30 points): deducted based on incomplete items
- **Risk penalty**: deducted per risk alert (low=4, medium=9, high=16, critical=26 points)

### Risk Alerts

Automatically detected delivery risks:

| Risk | What It Means | When Triggered |
|------|--------------|----------------|
| High Carryover | Too many items not completed | ≥1 carryover item |
| Long-running Issues | Old open issues | Open issues older than 14 days |
| Late Merge | PRs merged after sprint end | Any PR merged past the end date |
| Blocked Items | Work items are stuck | Issues with "blocked"/"blocker" labels |
| Inactive Issues | Stale open issues | No updates for 14+ days |

### Sync

The process of pulling data from GitHub/Jira/GitLab into SprintForge. Can be triggered manually or scheduled (hourly/daily/weekly).

---

## 12. FAQ & Troubleshooting

### Q: I don't see any sprint data after connecting GitHub

**A:** Make sure you:
1. Completed all 4 steps of the integration wizard
2. Triggered a sync in Step 4 (or waited for scheduled sync)
3. Your repository has GitHub milestones or issues with sprint-related labels
4. Selected the project at `/integrated-repos`

### Q: The Dashboard shows "No project selected"

**A:** Go to **Repos** (header nav) → select a project → click **"Use Selected Project"**. The selected project is stored in your browser's localStorage.

### Q: Charts on Dashboard/Reports show "No data"

**A:** This means no sprint data exists yet. Ensure:
1. At least one sync has completed successfully
2. Your repository has issues and PRs
3. Field mappings are configured (Step 3 of integration setup)

### Q: AI document generation failed

**A:** Check that:
1. The backend server is running
2. An AI model is configured (check server `.env` for API keys)
3. The sprint has items (empty sprints may not generate useful content)

### Q: Publishing to GitHub failed

**A:** Verify:
1. Your GitHub token has `repo` write access
2. The branch exists in the repository
3. For issue comments, the issue number is valid and the issue exists
4. The integration is connected (not in "re-auth-required" state)

### Q: Health score seems too low

**A:** The health score deducts heavily for risks. A sprint with 3 high-severity risks loses 48 points from risks alone. Check the Risk Alerts section in Sprint Detail to see what's driving the score down. Common causes:
- Many carryover items
- Old unresolved issues in the repository
- PRs merged after the sprint end date

### Q: I want to track a different repository

**A:**
1. Go to **Integrations** → click **"Configure"** on your connection
2. In Step 2, select/deselect repositories
3. Save and re-sync
4. Go to **Repos** and select the new project

### Q: How do I change sync frequency?

**A:**
1. Go to **Integrations** → click **"Configure"** on your connection
2. Navigate to Step 4 (Finalize)
3. Change the frequency dropdown
4. Click **"Save Schedule"**

### Q: Can I use SprintForge with Jira or GitLab?

**A:** Yes. The integration setup supports GitHub, Jira Cloud, and GitLab. The setup flow is similar — provide credentials in Step 1, select projects in Step 2, configure mappings in Step 3. Note that publishing to Jira/GitLab is not yet available (GitHub only for now).

### Q: How do I export my data?

**A:** Go to **Reports** → click **"Export CSV"**. This downloads a CSV file with all sprint comparison data that you can open in Excel, Google Sheets, or any spreadsheet tool.

### Q: Where is my data stored?

**A:**
- **Server-side:** MongoDB database (sprints, items, risks, documents, sync history)
- **Browser-side:** localStorage stores your auth tokens and selected project context
- **No data** is sent to third parties other than the AI model provider for document generation

---

## Keyboard Shortcuts & Tips

- **Browser back/forward** — works with all navigation in the app
- **Ctrl+Click** any link to open in a new tab
- The **sidebar on Dashboard** can be collapsed for more screen space
- Use the **search fields** on Repos and Integrated Repos pages to quickly find projects
- **Filter buttons** on the Sprint Items table let you focus on specific status types
- **Sort columns** in the Sprint Comparison table by clicking any header

---

## Page Reference

| Page | URL | Purpose |
|------|-----|---------|
| Home | `/` | Landing page |
| Login | `/login` | Sign in |
| Register | `/register` | Create account |
| Dashboard | `/dashboard` | Charts, stats, overview |
| Repos | `/repos` | View repos with sprint health |
| Integrated Repos | `/integrated-repos` | Select project to work with |
| Sprint Detail | `/sprints/:owner/:repo/:id` | Deep dive into a single sprint |
| Documents | `/documents` | Generate and publish AI docs |
| Reports | `/reports` | Analytics and CSV export |
| Integrations | `/integrations` | Manage provider connections |
| Integration Setup | `/integrations/setup/:provider` | 4-step connection wizard |
| Settings | `/settings` | Account info, project context |
