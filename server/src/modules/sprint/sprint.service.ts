import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Sprint } from '../../schemas/sprint.schema.js';
import { SprintItem } from '../../schemas/sprint-item.schema.js';
import { Issue } from '../../schemas/issue.schema.js';
import { PullRequest } from '../../schemas/pull-request.schema.js';
import { RiskAlert } from '../../schemas/risk-alert.schema.js';
import { Repo } from '../../schemas/repo.schema.js';

type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';
type RiskType =
  | 'high_carryover'
  | 'long_running_issue'
  | 'late_merge'
  | 'blocked_items'
  | 'inactive_issue';

@Injectable()
export class SprintService {
  constructor(
    @InjectModel(Repo.name) private readonly repoModel: Model<Repo>,
    @InjectModel(Sprint.name) private sprintModel: Model<Sprint>,
    @InjectModel(SprintItem.name) private sprintItemModel: Model<SprintItem>,
    @InjectModel(Issue.name) private issueModel: Model<Issue>,
    @InjectModel(PullRequest.name) private prModel: Model<PullRequest>,
    @InjectModel(RiskAlert.name) private riskAlertModel: Model<RiskAlert>,
  ) {}

  async listSprintsByFullName(fullName: string) {
    const repoDoc = await this.repoModel.findOne({ fullName: fullName.trim() });
    if (!repoDoc) {
      return [];
    }
    return this.enrichSprints(repoDoc);
  }

  async listSprints(owner: string, repo: string) {
    const repoDoc = await this.findRepoByOwnerAndName(owner, repo);
    if (!repoDoc) {
      return [];
    }
    return this.enrichSprints(repoDoc);
  }

  private async enrichSprints(repoDoc: Repo) {
    const sprints = await this.sprintModel.find({ repoId: repoDoc._id }).sort({ startDate: -1 });
    if (sprints.length === 0) {
      return [];
    }

    const counts = await this.sprintItemModel.aggregate<{
      _id: unknown;
      total: number;
      done: number;
      carryover: number;
    }>([
      { $match: { sprintId: { $in: sprints.map((item) => item._id) } } },
      {
        $group: {
          _id: '$sprintId',
          total: { $sum: 1 },
          done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
          carryover: { $sum: { $cond: [{ $eq: ['$status', 'carryover'] }, 1, 0] } },
        },
      },
    ]);

    const countsBySprintId = new Map(
      counts.map((entry) => [
        String(entry._id),
        {
          total: entry.total,
          done: entry.done,
          carryover: entry.carryover,
        },
      ]),
    );

    return sprints.map((sprint) => {
      const computed = countsBySprintId.get(String(sprint._id));
      if (!computed) {
        return sprint;
      }

      return {
        ...sprint.toObject(),
        totalItems: computed.total,
        completedItems: computed.done,
        carryOverItems: computed.carryover,
      };
    });
  }

  async getSprintDetail(owner: string, repo: string, sprintId: string) {
    const repoDoc = await this.findRepoByOwnerAndName(owner, repo);
    if (!repoDoc) {
      return null;
    }

    const sprint = await this.sprintModel.findById(sprintId);
    if (!sprint || String(sprint.repoId) !== String(repoDoc._id)) {
      return null;
    }

    const [items, issues, prs] = await Promise.all([
      this.sprintItemModel.find({ sprintId: sprint._id }),
      this.issueModel.find({ repoId: sprint.repoId }),
      this.prModel.find({ repoId: sprint.repoId }),
    ]);

    const derivedTotals = this.computeSprintTotals(items);
    if (
      sprint.totalItems !== derivedTotals.totalItems ||
      sprint.completedItems !== derivedTotals.completedItems ||
      sprint.carryOverItems !== derivedTotals.carryOverItems
    ) {
      sprint.totalItems = derivedTotals.totalItems;
      sprint.completedItems = derivedTotals.completedItems;
      sprint.carryOverItems = derivedTotals.carryOverItems;
      await sprint.save();
    }

    const risks = await this.recomputeAndPersistRiskAlerts(sprint, items, issues, prs);
    const mergedPRs = prs.filter((pr) => pr.state === 'merged');
    const healthScore = this.computeHealthScore(sprint, risks);

    return {
      ...sprint.toObject(),
      items,
      mergedPRs,
      healthScore,
      risks,
    };
  }

  async getSprintItems(owner: string, repo: string, sprintId: string) {
    const repoDoc = await this.findRepoByOwnerAndName(owner, repo);
    if (!repoDoc) {
      return [];
    }

    const sprint = await this.sprintModel.findById(sprintId).select('repoId');
    if (!sprint || String(sprint.repoId) !== String(repoDoc._id)) {
      return [];
    }

    return this.sprintItemModel.find({ sprintId });
  }

  async getOrRecomputeRiskAlertsBySprintId(sprintId: string) {
    const sprint = await this.sprintModel.findById(sprintId);
    if (!sprint) {
      return [];
    }

    const [items, issues, prs] = await Promise.all([
      this.sprintItemModel.find({ sprintId: sprint._id }),
      this.issueModel.find({ repoId: sprint.repoId }),
      this.prModel.find({ repoId: sprint.repoId }),
    ]);

    return this.recomputeAndPersistRiskAlerts(sprint, items, issues, prs);
  }

  async getSprintDetailByFullName(fullName: string, sprintId: string) {
    const repoDoc = await this.repoModel.findOne({ fullName: fullName.trim() });
    if (!repoDoc) return null;

    const sprint = await this.sprintModel.findById(sprintId);
    if (!sprint || String(sprint.repoId) !== String(repoDoc._id)) return null;

    const [items, issues, prs] = await Promise.all([
      this.sprintItemModel.find({ sprintId: sprint._id }),
      this.issueModel.find({ repoId: sprint.repoId }),
      this.prModel.find({ repoId: sprint.repoId }),
    ]);

    const derivedTotals = this.computeSprintTotals(items);
    if (
      sprint.totalItems !== derivedTotals.totalItems ||
      sprint.completedItems !== derivedTotals.completedItems ||
      sprint.carryOverItems !== derivedTotals.carryOverItems
    ) {
      sprint.totalItems = derivedTotals.totalItems;
      sprint.completedItems = derivedTotals.completedItems;
      sprint.carryOverItems = derivedTotals.carryOverItems;
      await sprint.save();
    }

    const risks = await this.recomputeAndPersistRiskAlerts(sprint, items, issues, prs);
    const mergedPRs = prs.filter((pr) => pr.state === 'merged');
    const healthScore = this.computeHealthScore(sprint, risks);

    return { ...sprint.toObject(), items, mergedPRs, healthScore, risks };
  }

  private async findRepoByOwnerAndName(owner: string, repo: string) {
    return this.repoModel.findOne({
      owner: owner.trim(),
      name: repo.trim(),
    });
  }

  private computeSprintTotals(items: SprintItem[]) {
    let totalItems = 0;
    let completedItems = 0;
    let carryOverItems = 0;

    for (const item of items) {
      totalItems += 1;
      if (item.status === 'done') {
        completedItems += 1;
      }
      if (item.status === 'carryover') {
        carryOverItems += 1;
      }
    }

    return {
      totalItems,
      completedItems,
      carryOverItems,
    };
  }

  private async recomputeAndPersistRiskAlerts(
    sprint: Sprint,
    items: SprintItem[],
    issues: Issue[],
    prs: PullRequest[],
  ) {
    const computed = this.computeRiskAlerts(sprint, items, issues, prs);
    await this.riskAlertModel.deleteMany({ sprintId: sprint._id });
    if (computed.length === 0) {
      return [];
    }

    const created = await this.riskAlertModel.insertMany(
      computed.map((entry) => ({
        sprintId: sprint._id,
        type: entry.type,
        severity: entry.severity,
        title: entry.title,
        description: entry.description,
      })),
      { ordered: false },
    );

    return created.sort((a, b) => this.riskSeverityRank(b.severity) - this.riskSeverityRank(a.severity));
  }

  private computeRiskAlerts(
    sprint: Sprint,
    items: SprintItem[],
    issues: Issue[],
    prs: PullRequest[],
  ): Array<{
    type: RiskType;
    severity: RiskSeverity;
    title: string;
    description: string;
  }> {
    const alerts: Array<{
      type: RiskType;
      severity: RiskSeverity;
      title: string;
      description: string;
    }> = [];

    const totalItems = items.length;
    const carryoverItems = items.filter((item) => item.status === 'carryover').length;
    const carryoverRate = totalItems > 0 ? carryoverItems / totalItems : 0;

    if (carryoverItems >= 1) {
      const severity: RiskSeverity =
        carryoverRate >= 0.5 || carryoverItems >= 5
          ? 'critical'
          : carryoverRate >= 0.3 || carryoverItems >= 3
            ? 'high'
            : 'medium';
      alerts.push({
        type: 'high_carryover',
        severity,
        title: 'Carry-over Risk',
        description: `${carryoverItems} carry-over items (${Math.round(carryoverRate * 100)}%) detected for sprint ${sprint.name}.`,
      });
    }

    const blockedItems = items.filter((item) =>
      (item.labels ?? []).some((label) => {
        const normalized = label.toLowerCase();
        return normalized.includes('blocked') || normalized.includes('blocker');
      }),
    );
    if (blockedItems.length > 0) {
      alerts.push({
        type: 'blocked_items',
        severity: blockedItems.length >= 3 ? 'high' : 'medium',
        title: 'Blocked Work Items',
        description: `${blockedItems.length} sprint items are marked blocked/blocker.`,
      });
    }

    const now = Date.now();
    const longRunningIssues = issues.filter((issue) => {
      if (issue.state === 'closed') {
        return false;
      }
      const ageDays = (now - new Date(issue.githubCreatedAt).getTime()) / (1000 * 60 * 60 * 24);
      return ageDays >= 14;
    });
    if (longRunningIssues.length > 0) {
      alerts.push({
        type: 'long_running_issue',
        severity: longRunningIssues.length >= 5 ? 'high' : 'medium',
        title: 'Long-running Open Issues',
        description: `${longRunningIssues.length} open issues are older than 14 days.`,
      });
    }

    const inactiveIssues = issues.filter((issue) => {
      const updatedAt = this.getIssueUpdatedAt(issue);
      if (issue.state === 'closed' || !updatedAt) {
        return false;
      }
      const inactiveDays = (now - updatedAt.getTime()) / (1000 * 60 * 60 * 24);
      return inactiveDays >= 14;
    });
    if (inactiveIssues.length > 0) {
      alerts.push({
        type: 'inactive_issue',
        severity: inactiveIssues.length >= 5 ? 'medium' : 'low',
        title: 'Inactive Open Issues',
        description: `${inactiveIssues.length} open issues have had no updates for 14+ days.`,
      });
    }

    const sprintEndTime = new Date(sprint.endDate).getTime();
    const lateMerges = prs.filter((pr) => {
      if (pr.state !== 'merged' || !pr.mergedAt) {
        return false;
      }
      return new Date(pr.mergedAt).getTime() > sprintEndTime;
    });
    if (lateMerges.length > 0) {
      alerts.push({
        type: 'late_merge',
        severity: lateMerges.length >= 4 ? 'high' : 'medium',
        title: 'Late Merge Activity',
        description: `${lateMerges.length} pull requests were merged after sprint end date.`,
      });
    }

    return alerts;
  }

  private computeHealthScore(sprint: Sprint, risks: RiskAlert[]) {
    const total = Math.max(sprint.totalItems, 0);
    const done = Math.max(sprint.completedItems, 0);
    const doneRate = total > 0 ? done / total : 0.5;

    const deliveryPenalty = Math.round((1 - doneRate) * 30);
    const riskPenalty = risks.reduce((sum, risk) => {
      const severityPenalty = {
        low: 4,
        medium: 9,
        high: 16,
        critical: 26,
      } as const;
      return sum + (severityPenalty[risk.severity as keyof typeof severityPenalty] ?? 0);
    }, 0);

    return Math.max(0, Math.min(100, 100 - deliveryPenalty - riskPenalty));
  }

  private riskSeverityRank(severity: string) {
    const order: Record<string, number> = {
      low: 1,
      medium: 2,
      high: 3,
      critical: 4,
    };
    return order[severity] ?? 0;
  }

  private getIssueUpdatedAt(issue: Issue) {
    const value = (issue as unknown as { updatedAt?: Date }).updatedAt;
    return value instanceof Date ? value : null;
  }
}
