# SprintForge AI — Manual Testing Guide

Complete end-to-end manual testing guide covering every feature from account creation to final report export.

---

## Prerequisites

### Environment Setup

| Service         | URL                                | Notes                              |
| --------------- | ---------------------------------- | ---------------------------------- |
| Frontend (dev)  | `http://localhost:5173`            | `cd Client && npm run dev`         |
| Backend API     | `http://localhost:8000/api`        | `cd server && npm run start:dev`   |
| Swagger Docs    | `http://localhost:8000/api/docs`   | Auto-generated API docs            |
| MongoDB         | `mongodb://localhost:27017`        | DB name: `sprintforge`             |

### Required Accounts / Tokens

- A **GitHub Personal Access Token** (classic or fine-grained) with `repo` scope
- A GitHub repository with issues, PRs, and milestones (for sprint data)
- _(Optional)_ Jira Cloud instance with API token
- _(Optional)_ GitLab instance with PAT

---

## Test Sections

1. [Splash Screen & Landing Page](#1-splash-screen--landing-page)
2. [Authentication — Register & Login](#2-authentication--register--login)
3. [Route Protection (Auth Guard)](#3-route-protection-auth-guard)
4. [Integration Setup — 4-Step Wizard](#4-integration-setup--4-step-wizard)
5. [Integrated Repos — Project Selection](#5-integrated-repos--project-selection)
6. [Repos Page — Sprint Health & Linking](#6-repos-page--sprint-health--linking)
7. [Sprint Detail Page](#7-sprint-detail-page)
8. [Dashboard — Charts & Sidebar](#8-dashboard--charts--sidebar)
9. [Documents — AI Generation & Publish](#9-documents--ai-generation--publish)
10. [Reports & Analytics](#10-reports--analytics)
11. [Settings Page](#11-settings-page)
12. [Navigation & Header](#12-navigation--header)
13. [Error Handling & Edge Cases](#13-error-handling--edge-cases)

---

## 1. Splash Screen & Landing Page

### TC-1.1: Splash Screen Animation

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Open `http://localhost:5173` in browser | Splash screen appears with animated logo, hex grid, floating orbs, and progress bar |
| 2 | Wait ~4 seconds | Splash screen fades out, app content loads |
| 3 | Observe progress bar | Progress bar fills across 5 segments during the animation |

### TC-1.2: Home Page Content

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | After splash, observe the landing page | Hero section visible with title, description, and "Get Started" CTA |
| 2 | Scroll down | Feature cards visible: GitHub-Native Sync, AI Documentation, Risk Detection, Auto-Publish |
| 3 | Scroll to "How It Works" | 3-step flow visible: Connect Repos → AI Analyzes → Get Intelligence |
| 4 | Scroll to stats section | Shows: 10x Faster Reports, 100% Sprint Coverage, 0 Manual Effort, 24/7 AI Monitoring |
| 5 | Scroll to bottom | Final CTA: "Start Free" button and footer with copyright |

### TC-1.3: Home Page CTAs

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Get Started" button | Navigates to `/dashboard` → **redirected to `/login`** (not authenticated) |
| 2 | Click "Connect Integrations" button | Navigates to `/integrations` → **redirected to `/login`** |
| 3 | Click "Start Free" button at bottom | Navigates to `/dashboard` → **redirected to `/login`** |

---

## 2. Authentication — Register & Login

### TC-2.1: Registration — Happy Path

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/register` | Registration form visible with Name, Email, Password fields |
| 2 | Enter valid name: `Test User` | Field accepts input |
| 3 | Enter valid email: `test@example.com` | Field accepts input |
| 4 | Enter valid password: `Password123!` | Field accepts input (masked) |
| 5 | Click "Create Account" | Loading spinner on button, request sent to `POST /api/auth/register` |
| 6 | Wait for response | Redirected to `/dashboard`, user name visible in header |

### TC-2.2: Registration — Validation Errors

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Leave all fields empty, click "Create Account" | Browser's native validation prevents submit (required fields) |
| 2 | Enter invalid email format: `notanemail` | Browser validation shows email format error |
| 3 | Register with an already existing email | Error message displayed: registration failed |

### TC-2.3: Login — Happy Path

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/login` | Login form visible with Email and Password fields |
| 2 | Enter registered email and password | Fields accept input |
| 3 | Click "Sign In" | Loading spinner, request sent to `POST /api/auth/login` |
| 4 | Wait for response | Redirected to `/dashboard`, user name in header, auth token stored in localStorage |

### TC-2.4: Login — Invalid Credentials

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Enter wrong email/password combination | Error message: "Login failed" or API error message |
| 2 | Button returns to normal state | No redirect, form remains on screen |

### TC-2.5: Login — Redirect Back

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | While logged out, navigate to `/reports` | Redirected to `/login` |
| 2 | Log in with valid credentials | Redirected to `/reports` (original destination), NOT to `/dashboard` |

### TC-2.6: Logout

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | While logged in, click "Sign Out" in header | Redirected to `/login` |
| 2 | Check localStorage | `auth_token`, `refresh_token`, `auth_user` keys removed |
| 3 | Try to navigate to `/dashboard` | Redirected to `/login` |

### TC-2.7: Login/Register Page — Already Authenticated

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | While logged in, navigate to `/login` | Immediately redirected to `/dashboard` |
| 2 | While logged in, navigate to `/register` | Immediately redirected to `/dashboard` |

---

## 3. Route Protection (Auth Guard)

### TC-3.1: Protected Routes — Unauthenticated

| # | Route | Expected Result |
|---|-------|-----------------|
| 1 | `/dashboard` | Redirected to `/login` |
| 2 | `/repos` | Redirected to `/login` |
| 3 | `/documents` | Redirected to `/login` |
| 4 | `/reports` | Redirected to `/login` |
| 5 | `/integrations` | Redirected to `/login` |
| 6 | `/integrated-repos` | Redirected to `/login` |
| 7 | `/settings` | Redirected to `/login` |
| 8 | `/sprints/owner/repo/123` | Redirected to `/login` |

### TC-3.2: Public Routes

| # | Route | Expected Result |
|---|-------|-----------------|
| 1 | `/` (Home) | Accessible without login |
| 2 | `/login` | Accessible without login |
| 3 | `/register` | Accessible without login |
| 4 | `/nonexistent-page` | Shows 404 Not Found page |

---

## 4. Integration Setup — 4-Step Wizard

> **Precondition:** Logged in. Have a GitHub PAT ready.

### TC-4.1: Navigate to Integration Setup

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Go to `/integrations` | Integration page loads showing connector grid |
| 2 | Observe integration health score | Health score shown as percentage with progress bar |
| 3 | Observe category tabs | Tabs: All Connectors, Source Control, Issue Tracking, Communication, Analytics |
| 4 | Click on GitHub connector card | Navigates to `/integrations/setup/github` |

### TC-4.2: Step 1 — Authentication (GitHub)

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Page loads at Step 1 | Step indicator shows step 1 of 4 highlighted |
| 2 | See "Add New Credential" section | Connection Name field and Personal Access Token field visible |
| 3 | Enter connection name: `My GitHub` | Field accepts input |
| 4 | Enter GitHub PAT | Password field accepts input |
| 5 | Click save/continue | Token validated against GitHub API, credential saved |
| 6 | Observe saved credential | Listed below with status "connected" and display name |
| 7 | Check "Data & Permissions" info | Shows checklist: read project structure, read PR/issue metadata, etc. |

### TC-4.3: Step 1 — Invalid Token

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Enter an invalid/expired PAT | Error message: authentication failed or invalid token |
| 2 | Form stays on Step 1 | User can retry with correct token |

### TC-4.4: Step 1 — Delete Credential

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click delete (trash icon) on a saved credential | Confirmation dialog appears |
| 2 | Confirm deletion | Credential removed from list |

### TC-4.5: Step 2 — Source Selection

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | After Step 1, click "Continue" | Step 2 loads: Organizations panel (left) + Repositories panel (right) |
| 2 | Observe organizations list | Personal account and organizations listed |
| 3 | Click an organization | Repository list updates to show repos for that org |
| 4 | Use search field | Repositories filtered by name |
| 5 | Check a repository checkbox | Repository selected, count updates ("N selected") |
| 6 | Click "Select All" | All visible repositories selected |
| 7 | Click "Deselect All" | All repositories deselected |
| 8 | Use pagination (Prev/Next) | Repository list pages through results |
| 9 | Select 1-3 repositories and click "Continue" | Proceeds to Step 3 |

### TC-4.6: Step 2 — Default Labels

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | In Sync Settings section, observe default labels | Pre-filled labels like "bug", "feature", "priority" |
| 2 | Click X on a label | Label removed |
| 3 | Click "Add label..." and type a new label | New label added to the list |

### TC-4.7: Step 3 — Field Mapping

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Step 3 loads | Mapping table visible with auto-detected mappings |
| 2 | Click "Rescan GitHub Sources" | Mappings refreshed/re-detected from repository labels |
| 3 | Observe mapping table | Columns: Source Label, SprintForge Concept, Description, Action |
| 4 | Change SprintForge Concept dropdown for a mapping | Dropdown shows: Defect, Enhancement, Task, Todo, Doing, Done, Blocked, Estimate |
| 5 | Click delete (trash) on a mapping | Mapping row removed |
| 6 | Add manual mapping: source=`priority`, type=`label`, target=`Task` | New mapping added to table |
| 7 | Observe mapping count | Shows "N mapping(s) configured" |
| 8 | Click "Save and Continue" | Proceeds to Step 4 |

### TC-4.8: Step 4 — Finalize & Sync

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Step 4 loads | Summary: N projects selected, N mappings configured |
| 2 | Observe sync schedule fields | Frequency dropdown, Time of Day, Timezone, Enable checkbox |
| 3 | Set frequency to "hourly" | Dropdown updates |
| 4 | Set time of day to "02:00" | Time field updates |
| 5 | Check "Enable schedule" | Checkbox checked |
| 6 | Click "Save Schedule & Start First Sync" | Sync triggered, status indicator updates |
| 7 | Observe sync status | Shows: running → completed/failed with duration and details |
| 8 | Observe worker health section | Shows worker status, last tick, last error (if any) |

### TC-4.9: Step 4 — Save & Exit

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Save & Exit" instead of triggering sync | Schedule saved, navigates back to Integrations page |

---

## 5. Integrated Repos — Project Selection

> **Precondition:** At least one integration configured with selected repositories.

### TC-5.1: View Integrated Projects

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/integrated-repos` | Breadcrumb: Integrations > Integrated Repos |
| 2 | Observe page | Total Selected Projects count visible |
| 3 | Projects grouped by integration connection | Each group shows: avatar, display name, provider, status, metadata |
| 4 | Each project row shows | Name, full name, description, visibility, stars |

### TC-5.2: Search Projects

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Type in search field | Projects filtered by name/provider/account in real-time |
| 2 | Clear search | All projects visible again |

### TC-5.3: Select & Use Project

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click on a project row | Radio button selected, row highlighted in blue |
| 2 | Observe selection bar | Shows "Selected: owner/repo (Connection Name)" |
| 3 | Click "Use Selected Project" | Toast: "Project selected", navigated to Documents page with query params |
| 4 | Check localStorage key `selected_integration_project` | Contains integrationId, provider, project info, selectedAt timestamp |

### TC-5.4: View Project Details

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Details" button on a project | Modal opens with full project info |
| 2 | Observe modal content | Name, Full Name, External ID, Owner, Visibility, Stars, Description, Selected Labels |
| 3 | Click "Close" | Modal closes |

### TC-5.5: Delete Project

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Delete" button on a project | Confirmation dialog: "Remove 'owner/repo' from Connection Name?" |
| 2 | Click "Remove" | Toast: "Project removed", project disappears from list |
| 3 | Click "Cancel" | Dialog closes, project remains |

### TC-5.6: Sprints Link

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Sprints" button on a project row | Navigates to `/repos` page |

### TC-5.7: Refresh

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Refresh" button | Spinner icon animates, project list reloaded from API |

---

## 6. Repos Page — Sprint Health & Linking

> **Precondition:** At least one integration with repos, sync completed so sprint data exists.

### TC-6.1: View Repositories

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/repos` | Grid shows: Repository/Project, Provider, Connection, Sprint Health/Risks |
| 2 | Each row shows | Repo full name, description, provider badge, connection link |

### TC-6.2: Sprint Health Insights

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe "Sprint Health / Risks" column | Loading state → then sprint name, health badge, risk badge |
| 2 | Health badge color | Green (≥80), Yellow (60-79), Red (<60) |
| 3 | Risk badge color | Green (0 risks), Yellow (low/med risks), Red (high/critical risks) |

### TC-6.3: Click Through to Sprint Detail

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click on health/risk badges for a repo | Navigates to `/sprints/:owner/:repo/:sprintId` |
| 2 | Observe "View sprint details →" hint text | Visible below the badges |

### TC-6.4: Search

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Type in search field | Repos filtered by name/fullName/connection in real-time |

### TC-6.5: No Sprint Data

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | View a repo that hasn't been synced | Shows "No sprint data yet" in the health column |

---

## 7. Sprint Detail Page

> **Precondition:** At least one sprint exists (sync completed for a repo).

### TC-7.1: Page Layout

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/sprints/:owner/:repo/:sprintId` | Page loads with sprint name, status badge, date range |
| 2 | Observe "Back to Repos" link | Clicking navigates to `/integrated-repos` |
| 3 | Observe status badge | Green=active, Blue=completed, Gray=planned |
| 4 | Observe date range | Shows formatted start — end date |

### TC-7.2: Health Score Gauge

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe circular gauge | SVG ring with score number in center |
| 2 | Check color | Green (≥80), Yellow (60-79), Red (<60) |
| 3 | Label text | "Health Score" below the gauge |

### TC-7.3: Stats Cards

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe 4 stat cards | Total Items, Done (green), Carryover (amber), Risks (red) |
| 2 | Values match sprint data | Numbers are consistent with items table counts |

### TC-7.4: Sprint Items Table

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe table | Columns: #, Title, Status, Labels, Assignees |
| 2 | Click "All" filter | All items shown |
| 3 | Click "Planned" filter | Only planned items shown, count in badge |
| 4 | Click "Done" filter | Only done items shown, count in badge |
| 5 | Click "Carryover" filter | Only carryover items shown, count in badge |
| 6 | Status badges | Blue=planned, Green=done, Amber=carryover |
| 7 | Labels | Displayed as gray chips |
| 8 | Assignees | Displayed as indigo chips |

### TC-7.5: Risk Alerts

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe risk alert cards | Each card has colored left border, icon, severity badge, title, description |
| 2 | Border colors | Red=critical, Orange=high, Yellow=medium, Blue=low |
| 3 | Icons | ShieldAlert=critical, AlertTriangle=high, AlertCircle=medium, Info=low |
| 4 | No risks case | Shows "No risk alerts for this sprint." |

### TC-7.6: Merged PRs

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe merged PRs list | Each PR shows: #number, title, author, merge date |
| 2 | Late merge indicator | PRs merged after sprint end show amber "Late" badge with clock icon |
| 3 | Click PR title | Opens PR URL in new tab |
| 4 | No PRs case | Shows "No merged PRs in this sprint." |

### TC-7.7: Quick Actions

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Generate Docs" | Navigates to `/documents?sprintId=...` |
| 2 | Click "View in GitHub" | Opens `github.com/:owner/:repo` in new tab |

### TC-7.8: Invalid Sprint

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/sprints/owner/repo/invalidid` | Error message or "Sprint not found" with back link |

---

## 8. Dashboard — Charts & Sidebar

> **Precondition:** Logged in, a project selected, sync completed with sprint data.

### TC-8.1: Sidebar

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/dashboard` | Sidebar visible on left (240px wide) with links: Overview, Sprints, Risks, Activity |
| 2 | "Overview" is active | Highlighted with primary color background |
| 3 | Click collapse toggle (chevron left) | Sidebar collapses to 64px, only icons visible |
| 4 | Click expand toggle (chevron right) | Sidebar expands back to 240px with labels |

### TC-8.2: Stats Row

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe 4 stat cards | Total Sprints, Avg Health, Items Delivered, Active Risks |
| 2 | Each card shows | Icon, metric value, label |
| 3 | Values are reasonable | Numbers based on synced sprint data |

### TC-8.3: Velocity Chart (Area)

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe "Velocity — Completion Rate" chart | Area chart with gradient fill |
| 2 | X-axis | Sprint names (truncated) |
| 3 | Y-axis | 0-100% |
| 4 | Hover over data point | Tooltip shows completion rate percentage |
| 5 | Data points | Up to 10 most recent sprints, oldest on left |

### TC-8.4: Health Trend Chart (Line, Dual Axis)

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe "Health Score & Risk Trend" chart | Two lines: green (health score) and red (risk count) |
| 2 | Left Y-axis | Health score (0-100) |
| 3 | Right Y-axis | Risk count |
| 4 | Hover | Tooltip shows both values for each sprint |

### TC-8.5: Risk Distribution Chart (Pie)

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe "Risk Distribution (Latest Sprint)" chart | Donut/pie chart showing risk types |
| 2 | Colors match risk types | Red=high_carryover, Orange=long_running, Yellow=late_merge, Purple=blocked, Gray=inactive |
| 3 | Legend | Shows risk type labels with color indicators |
| 4 | No risks case | Shows "No risks detected." |

### TC-8.6: Activity Feed

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe "Recent Activity" section | List of recent sprint events |
| 2 | Each item shows | Sprint name, items completed/total, health score, date |
| 3 | No activity case | Shows "No recent activity." |

### TC-8.7: Quick Actions

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe quick actions grid | 4 buttons: Generate Docs, Select Project, View Reports, Integrations |
| 2 | Click each button | Navigates to correct route |

### TC-8.8: No Project Selected

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Clear selected project (via Settings), go to Dashboard | Warning: "No project selected. Select a project from Repos first." |

---

## 9. Documents — AI Generation & Publish

> **Precondition:** Logged in, project selected, sync completed with sprint data.

### TC-9.1: Project Context Display

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/documents` | Selected project context shown: provider, integration, full name |
| 2 | No project selected | Warning message with link to Integrated Repos |

### TC-9.2: Sprint Selection

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe sprint dropdown | Lists available sprints for the selected project |
| 2 | Select a sprint from dropdown | Sprint ID set, documents section updates |
| 3 | Manually enter sprint ID in text field | 24-character MongoDB ObjectId accepted |
| 4 | Click "Reload" button | Documents refreshed for selected sprint |

### TC-9.3: Document Generation

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | For Sprint Summary, click "Generate" | Loading state, request to `POST /api/ai/sprint-summary` |
| 2 | Wait for response | Document content displayed, metadata shown (model, tokens, latency, date) |
| 3 | For Release Notes, click "Generate" | Same flow for release notes |
| 4 | For Technical Notes, click "Generate" | Same flow for tech notes |
| 5 | Click "Regenerate" on existing document | New version generated, content updated |

### TC-9.4: Publish — Commit Target

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Select publish target: "Repo Commit" | Branch and File Path fields appear |
| 2 | Branch defaults to `main` | Editable field |
| 3 | Path defaults to `docs/sprintforge/{sprintId}.md` | Editable field |
| 4 | Click "Publish" | Request to `POST /api/publish/:sprintId` |
| 5 | Wait for response | Success: published URL shown as clickable link |
| 6 | Click URL | Opens GitHub commit/file in new tab |

### TC-9.5: Publish — Issue Comment Target

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Select publish target: "Issue Comment" | Issue Number field appears |
| 2 | Enter valid issue number (e.g., `1`) | Field accepts input |
| 3 | Click "Publish" | Request sent, success URL shown |
| 4 | Click URL | Opens GitHub issue comment in new tab |

### TC-9.6: Publish — Disabled State

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Before generating any documents, observe Publish button | Button disabled |
| 2 | Generate at least one document | Publish button becomes enabled |

### TC-9.7: Non-GitHub Provider

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Select a Jira/GitLab project and go to Documents | Warning: publish only available for GitHub projects |

---

## 10. Reports & Analytics

> **Precondition:** Logged in, project selected, sync completed with multiple sprints (ideally 3+).

### TC-10.1: Page Load

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/reports` | Header: "Reports & Analytics" with bar chart icon |
| 2 | "Export CSV" button visible | Top right corner |
| 3 | Data fetched from 4 analytics endpoints | Sprint trends, risks, team, comparison |

### TC-10.2: Sprint Comparison Table

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe comparison table | Columns: Sprint, Dates, Items, Completion, Velocity, Health, Risks |
| 2 | Click "Sprint" column header | Rows sorted by sprint name (toggle asc/desc) |
| 3 | Click "Health" column header | Rows sorted by health score |
| 4 | Click "Risks" column header | Rows sorted by risk count |
| 5 | Health cell colors | Green (≥80), Yellow (60-79), Red (<60) |
| 6 | Risk cell colors | Green (0), Yellow (1-2), Red (3+) |
| 7 | Carryover indicator | Shows "(N carry)" in amber next to items when carryover > 0 |

### TC-10.3: Velocity Trend Chart

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe "Velocity Trend" chart | Dual-axis line chart |
| 2 | Blue line | Velocity (items/day) on left axis |
| 3 | Green line | Completion Rate % on right axis (0-100%) |
| 4 | Hover | Tooltip shows both values |
| 5 | Legend | Shows "Velocity (items/day)" and "Completion Rate %" |

### TC-10.4: Risk Analysis (Heatmap)

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe "Risk Analysis" section | Two charts side by side |
| 2 | Left: Pie chart "By Type" | Donut showing risk distribution by type with legend |
| 3 | Right: Bar chart "Frequency Over Time" | Bar chart showing risk count per sprint |
| 4 | Hover on pie segment | Tooltip shows risk type and count |
| 5 | Hover on bar | Tooltip shows sprint name and risk count |

### TC-10.5: Team Workload Chart

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Observe "Team Workload Distribution" chart | Horizontal stacked bar chart |
| 2 | Y-axis | Assignee names |
| 3 | Green bars | Completed items |
| 4 | Yellow bars | Carryover items |
| 5 | Legend | Shows "Completed" and "Carryover" |
| 6 | Hover on bar | Tooltip shows assignee stats |

### TC-10.6: CSV Export

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Export CSV" button | File download starts |
| 2 | Check downloaded file | Named `sprint-report-{timestamp}.csv` |
| 3 | Open CSV | Headers: Sprint, Start Date, End Date, Status, Total Items, Completed, Carryover, Completion Rate %, Velocity, Health Score, Risk Count |
| 4 | Verify data rows | Match the comparison table data |
| 5 | No data case | Button disabled when no comparison data |

### TC-10.7: No Project Selected

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Clear selected project, go to Reports | Warning: "No project selected. Select a project from Repos first." |

---

## 11. Settings Page

### TC-11.1: Account Information

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/settings` | Account section shows user's Name and Email |

### TC-11.2: Selected Project Context

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | With project selected | Shows: provider, project full name, selected date/time |
| 2 | Without project selected | Shows "No project selected yet" with "Choose Project" link |

### TC-11.3: Choose Project Link

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Choose Project" | Navigates to `/integrated-repos` |

### TC-11.4: Clear Selected Project

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Click "Clear Selected Project" | Confirmation dialog appears |
| 2 | Confirm | Project cleared from localStorage, page reloads |
| 3 | Verify | Dashboard and Documents pages show "no project selected" state |

---

## 12. Navigation & Header

### TC-12.1: Header Links (Authenticated)

| # | Link | Expected Route |
|---|------|----------------|
| 1 | Logo / App Name | `/` (Home) |
| 2 | Dashboard | `/dashboard` |
| 3 | Repos | `/integrated-repos` |
| 4 | Documents | `/documents` |
| 5 | Reports | `/reports` |
| 6 | Integrations | `/integrations` |
| 7 | Settings | `/settings` |

### TC-12.2: Active Link Highlighting

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to each page | Corresponding nav link highlighted in primary color |
| 2 | Other links | Gray text, not highlighted |

### TC-12.3: User Info

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | When authenticated | User name shown + "Sign Out" button |
| 2 | When not authenticated | "Sign In" button shown |

### TC-12.4: Header Sticky Behavior

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Scroll down on any long page | Header stays fixed at top with backdrop blur |

---

## 13. Error Handling & Edge Cases

### TC-13.1: API Server Down

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Stop the backend server | All pages show error messages (not blank/crashed) |
| 2 | Dashboard | Error message displayed gracefully |
| 3 | Documents | Error on sprint list load |
| 4 | Reports | Error on analytics load |

### TC-13.2: Token Expiry & Refresh

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Wait for access token to expire | Next API call triggers automatic token refresh |
| 2 | If refresh succeeds | Original request retried with new token, no user interruption |
| 3 | If refresh fails | Redirected to login page |

### TC-13.3: Invalid Sprint ID in URL

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/sprints/owner/repo/invalid123` | Error or "Sprint not found" message, not a crash |

### TC-13.4: Empty States

| # | Page | Expected Result |
|---|------|-----------------|
| 1 | Dashboard — no project | Warning message with guidance |
| 2 | Repos — no integrations | Empty state with icon, message, and link to Integrations |
| 3 | IntegratedRepos — no projects | Empty state: "No selected projects yet" |
| 4 | SprintDetail — no items | Table shows "No items match this filter." |
| 5 | SprintDetail — no risks | Shows "No risk alerts for this sprint." |
| 6 | SprintDetail — no PRs | Shows "No merged PRs in this sprint." |
| 7 | Reports — no sprints | Charts show "No data." / table shows "No sprint data available." |

### TC-13.5: Responsive Layout

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Resize browser to mobile width (~375px) | Layout stacks vertically, no horizontal overflow |
| 2 | Dashboard cards | Stack into single column |
| 3 | Charts | Resize responsively within containers |
| 4 | Tables | Horizontal scroll enabled on narrow screens |
| 5 | Sidebar | Collapsible, doesn't overlap content |

### TC-13.6: 404 Page

| # | Step | Expected Result |
|---|------|-----------------|
| 1 | Navigate to `/this-page-does-not-exist` | 404 Not Found page displayed |

---

## End-to-End Flow Checklist

Use this as a quick smoke test for the complete happy path:

- [ ] Open app → splash screen plays → home page loads
- [ ] Register a new account → redirected to dashboard
- [ ] Go to Integrations → click GitHub → complete 4-step setup
- [ ] Go to Integrated Repos → select a project → "Use Selected Project"
- [ ] Go to Documents → select a sprint → generate all 3 document types
- [ ] Publish as commit → verify URL works
- [ ] Publish as issue comment → verify URL works
- [ ] Go to Dashboard → verify charts render with data
- [ ] Go to Repos → see sprint health → click through to Sprint Detail
- [ ] Sprint Detail → verify gauge, table, risks, PRs, quick actions
- [ ] Go to Reports → verify comparison table, charts, team workload
- [ ] Export CSV → verify file downloads with correct data
- [ ] Go to Settings → verify account info and selected project
- [ ] Clear project → verify dashboard/documents show empty state
- [ ] Sign out → verify protected routes redirect to login
- [ ] Sign in → verify redirect back to previous page
