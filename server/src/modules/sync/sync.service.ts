import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Repo } from '../../schemas/repo.schema.js';
import { Issue } from '../../schemas/issue.schema.js';
import { PullRequest } from '../../schemas/pull-request.schema.js';
import { SyncRun } from '../../schemas/sync-run.schema.js';
import { Sprint } from '../../schemas/sprint.schema.js';
import { SprintItem } from '../../schemas/sprint-item.schema.js';
import { Milestone } from '../../schemas/milestone.schema.js';
import { GithubService } from '../github/github.service.js';

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    @InjectModel(Repo.name) private repoModel: Model<Repo>,
    @InjectModel(Issue.name) private issueModel: Model<Issue>,
    @InjectModel(PullRequest.name) private prModel: Model<PullRequest>,
    @InjectModel(SyncRun.name) private syncRunModel: Model<SyncRun>,
    @InjectModel(Sprint.name) private sprintModel: Model<Sprint>,
    @InjectModel(SprintItem.name) private sprintItemModel: Model<SprintItem>,
    @InjectModel(Milestone.name) private milestoneModel: Model<Milestone>,
    private github: GithubService,
  ) {}

  async syncRepo(owner: string, repoName: string, tokenOverride?: string) {
    this.logger.log(`Syncing ${owner}/${repoName}...`);

    // Upsert repo
    let repo = await this.repoModel.findOne({ fullName: `${owner}/${repoName}` });
    if (!repo) {
      const info = await this.github.fetchRepoInfo(owner, repoName, tokenOverride);
      repo = await this.repoModel.create({
        owner,
        name: repoName,
        fullName: `${owner}/${repoName}`,
        description: info.description || '',
        url: info.html_url,
      });
    }

    // Create sync run
    const syncRun = await this.syncRunModel.create({
      repoId: repo._id,
      status: 'running',
      startedAt: new Date(),
    });

    try {
      // Sync issues
      const issues = await this.github.fetchIssues(owner, repoName, 'all', tokenOverride);
      this.logger.log(`Fetched ${issues.length} items from GitHub issues API`);

      let issuesSynced = 0;
      for (const issue of issues) {
        if (issue.pull_request) continue;
        await this.issueModel.updateOne(
          { githubId: issue.id, repoId: repo._id },
          {
            $set: {
              githubId: issue.id,
              number: issue.number,
              title: issue.title,
              state: issue.state,
              labels: issue.labels.map((l: { name: string }) => l.name),
              assignees: issue.assignees.map((a: { login: string }) => a.login),
              githubCreatedAt: new Date(issue.created_at),
              closedAt: issue.closed_at ? new Date(issue.closed_at) : null,
              url: issue.html_url,
              repoId: repo._id,
            },
          },
          { upsert: true },
        );
        issuesSynced++;
      }

      // Sync PRs
      const prs = await this.github.fetchPullRequests(owner, repoName, 'all', tokenOverride);
      this.logger.log(`Fetched ${prs.length} PRs from GitHub`);

      let prsSynced = 0;
      for (const pr of prs) {
        const isMerged = !!pr.merged_at;

        const prData: Record<string, unknown> = {
          githubId: pr.id,
          number: pr.number,
          title: pr.title,
          body: pr.body || '',
          state: isMerged ? 'merged' : pr.state,
          author: pr.user.login,
          labels: pr.labels.map((l: { name: string }) => l.name),
          mergedAt: isMerged ? new Date(pr.merged_at) : null,
          linkedIssues: [],
          url: pr.html_url,
          repoId: repo._id,
        };

        // Fetch enhanced merge details for merged PRs
        if (isMerged) {
          try {
            const detail = await this.github.fetchPullRequestDetail(
              owner,
              repoName,
              pr.number,
              tokenOverride,
            );

            prData.mergedBy = detail.merged_by?.login ?? '';
            prData.additions = detail.additions ?? 0;
            prData.deletions = detail.deletions ?? 0;
            prData.changedFiles = detail.changed_files ?? 0;
            prData.sourceBranch = detail.head?.ref ?? '';
            prData.targetBranch = detail.base?.ref ?? '';
            prData.reviewers = (detail.requested_reviewers ?? [])
              .map((r: { login?: string }) => r.login)
              .filter(Boolean);

            const commits = await this.github.fetchCommitsForPR(
              owner,
              repoName,
              pr.number,
              tokenOverride,
            );
            prData.commitCount = commits.length;
            prData.commits = commits.slice(0, 20).map((c: any) => ({
              sha: c.sha,
              message: (c.commit?.message ?? '').slice(0, 500),
              author: c.author?.login ?? c.commit?.author?.name ?? '',
              date: c.commit?.author?.date ? new Date(c.commit.author.date) : new Date(),
            }));
          } catch (err) {
            this.logger.warn(
              `Failed to fetch merge details for PR #${pr.number}: ${err instanceof Error ? err.message : err}`,
            );
          }
        }

        await this.prModel.updateOne(
          { githubId: pr.id, repoId: repo._id },
          { $set: prData },
          { upsert: true },
        );
        prsSynced++;
      }

      // Sync milestones
      try {
        const milestones = await this.github.fetchMilestones(owner, repoName, 'all', tokenOverride);
        this.logger.log(`Fetched ${milestones.length} milestones from GitHub`);
        for (const ms of milestones) {
          await this.milestoneModel.updateOne(
            { externalId: ms.id, repoId: repo._id },
            {
              $set: {
                externalId: ms.id,
                number: ms.number,
                title: ms.title,
                description: ms.description || '',
                state: ms.state,
                dueOn: ms.due_on ? new Date(ms.due_on) : null,
                closedAt: ms.closed_at ? new Date(ms.closed_at) : null,
                openIssues: ms.open_issues ?? 0,
                closedIssues: ms.closed_issues ?? 0,
                url: ms.html_url,
                repoId: repo._id,
              },
            },
            { upsert: true },
          );
        }
      } catch (msErr) {
        this.logger.warn(
          `Failed to sync milestones for ${owner}/${repoName}: ${msErr instanceof Error ? msErr.message : msErr}`,
        );
      }

      // Generate issue-based sprints for report generation
      const realIssues = issues.filter((i: any) => !i.pull_request);
      const openCount = realIssues.filter((i: any) => i.state === 'open').length;
      const closedCount = realIssues.filter((i: any) => i.state === 'closed').length;
      this.logger.log(
        `Issues synced: ${issuesSynced} (open: ${openCount}, closed: ${closedCount}), PRs synced: ${prsSynced}`,
      );

      if (realIssues.length > 0) {
        await this.generateIssueBasedSprints(repo._id as Types.ObjectId, realIssues);
      } else if (prs.length > 0) {
        // No issues but has PRs — generate sprints from PR data
        const prAsIssues = prs.map((pr: any) => ({
          number: pr.number,
          title: pr.title,
          state: pr.merged_at ? 'closed' : pr.state === 'closed' ? 'closed' : 'open',
          created_at: pr.created_at,
          closed_at: pr.merged_at || pr.closed_at || null,
          updated_at: pr.updated_at,
          labels: (pr.labels ?? []).map((l: any) => typeof l === 'string' ? { name: l } : l),
          assignees: pr.user?.login ? [{ login: pr.user.login }] : [],
        }));
        await this.generateIssueBasedSprints(repo._id as Types.ObjectId, prAsIssues);
      }

      // Update sync run
      await this.syncRunModel.findByIdAndUpdate(syncRun._id, {
        status: 'completed',
        issuesSynced,
        prsSynced,
        endedAt: new Date(),
      });

      // Update repo syncedAt
      await this.repoModel.findByIdAndUpdate(repo._id, { syncedAt: new Date() });

      this.logger.log(`Sync completed for ${owner}/${repoName}`);
      return { syncRunId: syncRun._id, issuesSynced, prsSynced, status: 'completed' };
    } catch (error) {
      this.logger.error(
        `Sync failed for ${owner}/${repoName}: ${error instanceof Error ? error.message : error}`,
      );
      await this.syncRunModel.findByIdAndUpdate(syncRun._id, {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        endedAt: new Date(),
      });
      throw error;
    }
  }

  async syncGitlabRepo(
    baseUrl: string,
    projectId: string,
    fullName: string,
    token: string,
  ) {
    this.logger.log(`Syncing GitLab project ${fullName} (id=${projectId})...`);

    const parts = fullName.split('/');
    const owner = parts.slice(0, -1).join('/') || fullName;
    const repoName = parts[parts.length - 1] || fullName;

    // Upsert repo
    let repo = await this.repoModel.findOne({ fullName });
    if (!repo) {
      repo = await this.repoModel.create({
        owner,
        name: repoName,
        fullName,
        description: '',
        url: `${baseUrl}/${fullName}`,
      });
    }

    const syncRun = await this.syncRunModel.create({
      repoId: repo._id,
      status: 'running',
      startedAt: new Date(),
    });

    try {
      // Fetch GitLab issues
      const issues = await this.fetchAllGitlabPages<any>(
        baseUrl,
        `/projects/${encodeURIComponent(projectId)}/issues`,
        token,
        { state: 'all', per_page: 100 },
      );
      this.logger.log(`Fetched ${issues.length} issues from GitLab`);

      let issuesSynced = 0;
      for (const issue of issues) {
        await this.issueModel.updateOne(
          { githubId: issue.id, repoId: repo._id },
          {
            $set: {
              githubId: issue.id,
              number: issue.iid,
              title: issue.title,
              state: issue.state === 'closed' ? 'closed' : 'open',
              labels: issue.labels ?? [],
              assignees: (issue.assignees ?? []).map((a: any) => a.username),
              githubCreatedAt: new Date(issue.created_at),
              closedAt: issue.closed_at ? new Date(issue.closed_at) : null,
              url: issue.web_url,
              repoId: repo._id,
            },
          },
          { upsert: true },
        );
        issuesSynced++;
      }

      // Fetch GitLab merge requests
      const mrs = await this.fetchAllGitlabPages<any>(
        baseUrl,
        `/projects/${encodeURIComponent(projectId)}/merge_requests`,
        token,
        { state: 'all', per_page: 100 },
      );
      this.logger.log(`Fetched ${mrs.length} MRs from GitLab`);

      let prsSynced = 0;
      for (const mr of mrs) {
        const isMerged = mr.state === 'merged' || !!mr.merged_at;

        const prData: Record<string, unknown> = {
          githubId: mr.id,
          number: mr.iid,
          title: mr.title,
          body: mr.description || '',
          state: isMerged ? 'merged' : mr.state === 'closed' ? 'closed' : 'open',
          author: mr.author?.username ?? '',
          labels: mr.labels ?? [],
          mergedAt: mr.merged_at ? new Date(mr.merged_at) : null,
          mergedBy: mr.merge_user?.username ?? mr.merged_by?.username ?? '',
          sourceBranch: mr.source_branch ?? '',
          targetBranch: mr.target_branch ?? '',
          reviewers: (mr.reviewers ?? []).map((r: any) => r.username),
          linkedIssues: [],
          url: mr.web_url,
          repoId: repo._id,
        };

        // Fetch commits for merged MRs
        if (isMerged) {
          try {
            const commits = await this.fetchAllGitlabPages<any>(
              baseUrl,
              `/projects/${encodeURIComponent(projectId)}/merge_requests/${mr.iid}/commits`,
              token,
              { per_page: 100 },
            );
            prData.commitCount = commits.length;
            prData.commits = commits.slice(0, 20).map((c: any) => ({
              sha: c.id || c.short_id,
              message: (c.message ?? '').slice(0, 500),
              author: c.author_name ?? '',
              date: c.authored_date ? new Date(c.authored_date) : new Date(),
            }));
          } catch (err) {
            this.logger.warn(
              `Failed to fetch commits for MR !${mr.iid}: ${err instanceof Error ? err.message : err}`,
            );
          }
        }

        await this.prModel.updateOne(
          { githubId: mr.id, repoId: repo._id },
          { $set: prData },
          { upsert: true },
        );
        prsSynced++;
      }

      // Sync GitLab milestones
      try {
        const milestones = await this.fetchAllGitlabPages<any>(
          baseUrl,
          `/projects/${encodeURIComponent(projectId)}/milestones`,
          token,
          { per_page: 100 },
        );
        this.logger.log(`Fetched ${milestones.length} milestones from GitLab`);
        for (const ms of milestones) {
          await this.milestoneModel.updateOne(
            { externalId: ms.id, repoId: repo._id },
            {
              $set: {
                externalId: ms.id,
                number: ms.iid,
                title: ms.title,
                description: ms.description || '',
                state: ms.state === 'active' ? 'open' : 'closed',
                dueOn: ms.due_date ? new Date(ms.due_date) : null,
                closedAt: ms.closed_at ? new Date(ms.closed_at) : null,
                openIssues: ms.open_issues_count ?? 0,
                closedIssues: ms.closed_issues_count ?? 0,
                url: ms.web_url,
                repoId: repo._id,
              },
            },
            { upsert: true },
          );
        }
      } catch (msErr) {
        this.logger.warn(
          `Failed to sync milestones for ${fullName}: ${msErr instanceof Error ? msErr.message : msErr}`,
        );
      }

      // Generate sprints from issues or MRs
      const realIssues = issues.map((issue: any) => ({
        ...issue,
        number: issue.iid,
        created_at: issue.created_at,
        closed_at: issue.closed_at,
        updated_at: issue.updated_at,
        state: issue.state === 'closed' ? 'closed' : 'open',
        labels: (issue.labels ?? []).map((l: string) => ({ name: l })),
        assignees: (issue.assignees ?? []).map((a: any) => ({ login: a.username })),
      }));

      if (realIssues.length > 0) {
        await this.generateIssueBasedSprints(repo._id as Types.ObjectId, realIssues);
      } else if (mrs.length > 0) {
        // No issues but has MRs — generate sprints from merge request data
        await this.generateMRBasedSprints(repo._id as Types.ObjectId, mrs);
      }

      await this.syncRunModel.findByIdAndUpdate(syncRun._id, {
        status: 'completed',
        issuesSynced,
        prsSynced,
        endedAt: new Date(),
      });

      await this.repoModel.findByIdAndUpdate(repo._id, { syncedAt: new Date() });

      this.logger.log(`GitLab sync completed for ${fullName}`);
      return { syncRunId: syncRun._id, issuesSynced, prsSynced, status: 'completed' };
    } catch (error) {
      this.logger.error(
        `GitLab sync failed for ${fullName}: ${error instanceof Error ? error.message : error}`,
      );
      await this.syncRunModel.findByIdAndUpdate(syncRun._id, {
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        endedAt: new Date(),
      });
      throw error;
    }
  }

  async getSyncStatus(syncId: string) {
    return this.syncRunModel.findById(syncId);
  }

  private async generateIssueBasedSprints(repoId: Types.ObjectId, issues: any[]) {
    if (issues.length === 0) return;

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Sprint 1: "All Issues" — full project snapshot
    const allIssuesSprint = await this.upsertSprint(repoId, 'All Issues', {
      startDate: this.getOldestDate(issues),
      endDate: now,
      status: 'active',
    });
    await this.syncSprintItems(allIssuesSprint._id as Types.ObjectId, issues);

    // Sprint 2: "Recent Activity (30d)" — recent issues only
    const recentIssues = issues.filter((issue: any) => {
      const created = new Date(issue.created_at).getTime();
      const closed = issue.closed_at ? new Date(issue.closed_at).getTime() : 0;
      const updated = issue.updated_at ? new Date(issue.updated_at).getTime() : 0;
      return created >= thirtyDaysAgo.getTime() ||
        closed >= thirtyDaysAgo.getTime() ||
        updated >= thirtyDaysAgo.getTime();
    });

    if (recentIssues.length > 0) {
      const recentSprint = await this.upsertSprint(repoId, 'Recent Activity (30d)', {
        startDate: thirtyDaysAgo,
        endDate: now,
        status: 'active',
      });
      await this.syncSprintItems(recentSprint._id as Types.ObjectId, recentIssues);
    }

    // Sprint 3: "Open Issues" — only open issues
    const openIssues = issues.filter((issue: any) => issue.state === 'open');
    if (openIssues.length > 0) {
      const openSprint = await this.upsertSprint(repoId, 'Open Issues', {
        startDate: this.getOldestDate(openIssues),
        endDate: now,
        status: 'active',
      });
      await this.syncSprintItems(openSprint._id as Types.ObjectId, openIssues);
    } else {
      // All issues closed — remove Open Issues sprint or set to 0
      const existingOpenSprint = await this.sprintModel.findOne({ repoId, name: 'Open Issues' });
      if (existingOpenSprint) {
        await this.sprintItemModel.deleteMany({ sprintId: existingOpenSprint._id });
        await this.sprintModel.findByIdAndUpdate(existingOpenSprint._id, {
          totalItems: 0,
          completedItems: 0,
          carryOverItems: 0,
          status: 'completed',
        });
      }
    }
  }

  private async generateMRBasedSprints(repoId: Types.ObjectId, mrs: any[]) {
    if (mrs.length === 0) return;

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Convert MRs to a sprint-item-compatible format
    const toSprintItems = (mrList: any[]) =>
      mrList.map((mr: any) => ({
        number: mr.iid,
        title: mr.title,
        state: mr.state === 'merged' || !!mr.merged_at ? 'closed' : mr.state === 'closed' ? 'closed' : 'open',
        created_at: mr.created_at,
        closed_at: mr.merged_at || mr.closed_at || null,
        updated_at: mr.updated_at,
        labels: (mr.labels ?? []).map((l: string) => ({ name: l })),
        assignees: mr.author?.username ? [{ login: mr.author.username }] : [],
      }));

    // Sprint 1: "All Merge Requests" — full project snapshot
    const allItems = toSprintItems(mrs);
    const allMRSprint = await this.upsertSprint(repoId, 'All Merge Requests', {
      startDate: this.getOldestDate(allItems),
      endDate: now,
      status: 'active',
    });
    await this.syncSprintItems(allMRSprint._id as Types.ObjectId, allItems);

    // Sprint 2: "Recent Activity (30d)" — recent MRs only
    const recentMRs = mrs.filter((mr: any) => {
      const created = new Date(mr.created_at).getTime();
      const merged = mr.merged_at ? new Date(mr.merged_at).getTime() : 0;
      const updated = mr.updated_at ? new Date(mr.updated_at).getTime() : 0;
      return created >= thirtyDaysAgo.getTime() ||
        merged >= thirtyDaysAgo.getTime() ||
        updated >= thirtyDaysAgo.getTime();
    });

    if (recentMRs.length > 0) {
      const recentSprint = await this.upsertSprint(repoId, 'Recent Activity (30d)', {
        startDate: thirtyDaysAgo,
        endDate: now,
        status: 'active',
      });
      await this.syncSprintItems(recentSprint._id as Types.ObjectId, toSprintItems(recentMRs));
    }

    // Sprint 3: "Open Merge Requests" — only open MRs
    const openMRs = mrs.filter((mr: any) => mr.state === 'opened');
    if (openMRs.length > 0) {
      const openSprint = await this.upsertSprint(repoId, 'Open Merge Requests', {
        startDate: this.getOldestDate(toSprintItems(openMRs)),
        endDate: now,
        status: 'active',
      });
      await this.syncSprintItems(openSprint._id as Types.ObjectId, toSprintItems(openMRs));
    }
  }

  private async upsertSprint(
    repoId: Types.ObjectId,
    name: string,
    data: { startDate: Date; endDate: Date; status: string },
  ) {
    const sprint = await this.sprintModel.findOneAndUpdate(
      { repoId, name },
      { repoId, name, ...data },
      { upsert: true, returnDocument: 'after' },
    );
    return sprint!;
  }

  private async syncSprintItems(sprintId: Types.ObjectId, issues: any[]) {
    await this.sprintItemModel.deleteMany({ sprintId });
    if (issues.length === 0) return;

    const items = issues.map((issue: any) => {
      const isClosed = issue.state === 'closed';
      const labels: string[] = issue.labels?.map((l: { name: string }) => l.name) ?? [];
      const hasCarryoverLabel = labels.some(
        (l) => l.toLowerCase().includes('carryover') || l.toLowerCase().includes('carry-over'),
      );

      let status: 'planned' | 'done' | 'carryover' = 'planned';
      if (isClosed) {
        status = 'done';
      } else if (hasCarryoverLabel) {
        status = 'carryover';
      }

      return {
        sprintId,
        issueNumber: issue.number,
        title: issue.title,
        status,
        labels,
        assignees: issue.assignees?.map((a: { login: string }) => a.login) ?? [],
      };
    });

    await this.sprintItemModel.insertMany(items, { ordered: false });

    const totalItems = items.length;
    const completedItems = items.filter((i) => i.status === 'done').length;
    const carryOverItems = items.filter((i) => i.status === 'carryover').length;

    this.logger.log(
      `Sprint items updated: total=${totalItems}, done=${completedItems}, carryover=${carryOverItems}`,
    );

    await this.sprintModel.findByIdAndUpdate(sprintId, {
      totalItems,
      completedItems,
      carryOverItems,
    });
  }

  private async fetchAllGitlabPages<T>(
    baseUrl: string,
    path: string,
    token: string,
    params: Record<string, string | number | boolean | undefined>,
    maxPages = 10,
  ): Promise<T[]> {
    const items: T[] = [];
    let page = 1;

    while (page <= maxPages) {
      const url = new URL(`/api/v4${path}`, `${baseUrl}/`);
      for (const [key, value] of Object.entries({ ...params, page })) {
        if (value === undefined || value === null || String(value) === '') continue;
        url.searchParams.set(key, String(value));
      }

      const res = await fetch(url, {
        headers: { 'Private-Token': token, Accept: 'application/json' },
      });

      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`GitLab API error: ${res.status} - ${body.slice(0, 200)}`);
      }

      const data = (await res.json()) as T[];
      items.push(...data);

      const nextPage = Number(res.headers.get('x-next-page') ?? '0');
      if (!Number.isFinite(nextPage) || nextPage <= page || data.length === 0) break;
      page = nextPage;
    }

    return items;
  }

  private getOldestDate(issues: any[]): Date {
    let oldest = Date.now();
    for (const issue of issues) {
      const created = new Date(issue.created_at).getTime();
      if (created < oldest) {
        oldest = created;
      }
    }
    return new Date(oldest);
  }
}
