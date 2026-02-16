import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Sprint } from '../../schemas/sprint.schema.js';
import { SprintItem } from '../../schemas/sprint-item.schema.js';
import { RiskAlert } from '../../schemas/risk-alert.schema.js';
import { Repo } from '../../schemas/repo.schema.js';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectModel(Repo.name) private readonly repoModel: Model<Repo>,
    @InjectModel(Sprint.name) private readonly sprintModel: Model<Sprint>,
    @InjectModel(SprintItem.name) private readonly sprintItemModel: Model<SprintItem>,
    @InjectModel(RiskAlert.name) private readonly riskAlertModel: Model<RiskAlert>,
  ) {}

  async getSprintTrends(owner: string, repo: string, limit = 10) {
    const repoDoc = await this.findRepo(owner, repo);
    if (!repoDoc) return [];
    return this.computeSprintTrends(repoDoc, limit);
  }

  private async computeSprintTrends(repoDoc: Repo, limit = 10) {
    const sprints = await this.sprintModel
      .find({ repoId: repoDoc._id })
      .sort({ startDate: -1 })
      .limit(limit);

    if (sprints.length === 0) return [];

    const sprintIds = sprints.map((s) => s._id);

    const [itemCounts, riskCounts] = await Promise.all([
      this.sprintItemModel.aggregate<{
        _id: unknown;
        total: number;
        done: number;
        carryover: number;
      }>([
        { $match: { sprintId: { $in: sprintIds } } },
        {
          $group: {
            _id: '$sprintId',
            total: { $sum: 1 },
            done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
            carryover: { $sum: { $cond: [{ $eq: ['$status', 'carryover'] }, 1, 0] } },
          },
        },
      ]),
      this.riskAlertModel.aggregate<{
        _id: unknown;
        count: number;
        severityPenalty: number;
      }>([
        { $match: { sprintId: { $in: sprintIds } } },
        {
          $group: {
            _id: '$sprintId',
            count: { $sum: 1 },
            severityPenalty: {
              $sum: {
                $switch: {
                  branches: [
                    { case: { $eq: ['$severity', 'low'] }, then: 4 },
                    { case: { $eq: ['$severity', 'medium'] }, then: 9 },
                    { case: { $eq: ['$severity', 'high'] }, then: 16 },
                    { case: { $eq: ['$severity', 'critical'] }, then: 26 },
                  ],
                  default: 0,
                },
              },
            },
          },
        },
      ]),
    ]);

    const itemMap = new Map(itemCounts.map((c) => [String(c._id), c]));
    const riskMap = new Map(riskCounts.map((c) => [String(c._id), c]));

    return sprints.reverse().map((sprint) => {
      const items = itemMap.get(String(sprint._id));
      const risks = riskMap.get(String(sprint._id));

      const total = items?.total ?? sprint.totalItems ?? 0;
      const done = items?.done ?? sprint.completedItems ?? 0;
      const carryover = items?.carryover ?? sprint.carryOverItems ?? 0;
      const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;
      const durationDays = Math.max(
        1,
        Math.ceil(
          (new Date(sprint.endDate).getTime() - new Date(sprint.startDate).getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      );
      const velocity = +(done / durationDays).toFixed(2);

      const deliveryPenalty = Math.round((1 - (total > 0 ? done / total : 0.5)) * 30);
      const riskPenalty = risks?.severityPenalty ?? 0;
      const healthScore = Math.max(0, Math.min(100, 100 - deliveryPenalty - riskPenalty));

      return {
        sprintId: String(sprint._id),
        name: sprint.name,
        startDate: sprint.startDate,
        endDate: sprint.endDate,
        status: sprint.status,
        totalItems: total,
        completedItems: done,
        carryoverItems: carryover,
        completionRate,
        velocity,
        healthScore,
        riskCount: risks?.count ?? 0,
      };
    });
  }

  async getRiskAnalytics(owner: string, repo: string) {
    const repoDoc = await this.findRepo(owner, repo);
    if (!repoDoc) return { byType: {}, bySeverity: {}, timeline: [] };
    return this.computeRiskAnalytics(repoDoc);
  }

  private async computeRiskAnalytics(repoDoc: Repo) {
    const sprints = await this.sprintModel
      .find({ repoId: repoDoc._id })
      .sort({ startDate: -1 })
      .limit(20);
    if (sprints.length === 0) return { byType: {}, bySeverity: {}, timeline: [] };

    const sprintIds = sprints.map((s) => s._id);

    const [byType, bySeverity] = await Promise.all([
      this.riskAlertModel.aggregate<{ _id: string; count: number }>([
        { $match: { sprintId: { $in: sprintIds } } },
        { $group: { _id: '$type', count: { $sum: 1 } } },
      ]),
      this.riskAlertModel.aggregate<{ _id: string; count: number }>([
        { $match: { sprintId: { $in: sprintIds } } },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
    ]);

    const risksBySprintAgg = await this.riskAlertModel.aggregate<{
      _id: unknown;
      count: number;
    }>([
      { $match: { sprintId: { $in: sprintIds } } },
      { $group: { _id: '$sprintId', count: { $sum: 1 } } },
    ]);
    const risksBySprintMap = new Map(risksBySprintAgg.map((r) => [String(r._id), r.count]));

    const timeline = sprints.reverse().map((s) => ({
      sprintName: s.name,
      riskCount: risksBySprintMap.get(String(s._id)) ?? 0,
    }));

    return {
      byType: Object.fromEntries(byType.map((e) => [e._id, e.count])),
      bySeverity: Object.fromEntries(bySeverity.map((e) => [e._id, e.count])),
      timeline,
    };
  }

  async getTeamAnalytics(owner: string, repo: string) {
    const repoDoc = await this.findRepo(owner, repo);
    if (!repoDoc) return [];
    return this.computeTeamAnalytics(repoDoc);
  }

  private async computeTeamAnalytics(repoDoc: Repo) {
    const sprints = await this.sprintModel
      .find({ repoId: repoDoc._id })
      .sort({ startDate: -1 })
      .limit(10);
    if (sprints.length === 0) return [];

    const sprintIds = sprints.map((s) => s._id);
    const items = await this.sprintItemModel.find({ sprintId: { $in: sprintIds } });

    const assigneeMap = new Map<
      string,
      { assigned: number; completed: number; carryover: number }
    >();

    for (const item of items) {
      const assignees = item.assignees?.length ? item.assignees : ['unassigned'];
      for (const assignee of assignees) {
        const entry = assigneeMap.get(assignee) ?? { assigned: 0, completed: 0, carryover: 0 };
        entry.assigned += 1;
        if (item.status === 'done') entry.completed += 1;
        if (item.status === 'carryover') entry.carryover += 1;
        assigneeMap.set(assignee, entry);
      }
    }

    return Array.from(assigneeMap.entries())
      .map(([assignee, data]) => ({
        assignee,
        ...data,
        completionRate: data.assigned > 0 ? Math.round((data.completed / data.assigned) * 100) : 0,
      }))
      .sort((a, b) => b.assigned - a.assigned);
  }

  async getSprintComparison(owner: string, repo: string) {
    return this.getSprintTrends(owner, repo, 50);
  }

  private async findRepo(owner: string, repo: string) {
    return this.repoModel.findOne({ owner: owner.trim(), name: repo.trim() });
  }

  private async findRepoByFullName(fullName: string) {
    return this.repoModel.findOne({ fullName: fullName.trim() });
  }

  async getSprintTrendsByFullName(fullName: string, limit = 10) {
    const repoDoc = await this.findRepoByFullName(fullName);
    if (!repoDoc) return [];
    return this.computeSprintTrends(repoDoc, limit);
  }

  async getRiskAnalyticsByFullName(fullName: string) {
    const repoDoc = await this.findRepoByFullName(fullName);
    if (!repoDoc) return { byType: {}, bySeverity: {}, timeline: [] };
    return this.computeRiskAnalytics(repoDoc);
  }

  async getTeamAnalyticsByFullName(fullName: string) {
    const repoDoc = await this.findRepoByFullName(fullName);
    if (!repoDoc) return [];
    return this.computeTeamAnalytics(repoDoc);
  }

  async getSprintComparisonByFullName(fullName: string) {
    return this.getSprintTrendsByFullName(fullName, 50);
  }
}
