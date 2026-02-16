import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse } from '@/types';

export interface SprintTrend {
  sprintId: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  totalItems: number;
  completedItems: number;
  carryoverItems: number;
  completionRate: number;
  velocity: number;
  healthScore: number;
  riskCount: number;
}

export interface RiskAnalytics {
  byType: Record<string, number>;
  bySeverity: Record<string, number>;
  timeline: Array<{ sprintName: string; riskCount: number }>;
}

export interface TeamMember {
  assignee: string;
  assigned: number;
  completed: number;
  carryover: number;
  completionRate: number;
}

export const analyticsService = {
  async getSprintTrends(owner: string, repo: string, limit = 10) {
    const { data } = await apiClient.get<ApiResponse<SprintTrend[]>>(
      ENDPOINTS.ANALYTICS.SPRINT_TRENDS(owner, repo),
      { params: { limit } },
    );
    return data;
  },

  async getRiskAnalytics(owner: string, repo: string) {
    const { data } = await apiClient.get<ApiResponse<RiskAnalytics>>(
      ENDPOINTS.ANALYTICS.RISKS(owner, repo),
    );
    return data;
  },

  async getTeamAnalytics(owner: string, repo: string) {
    const { data } = await apiClient.get<ApiResponse<TeamMember[]>>(
      ENDPOINTS.ANALYTICS.TEAM(owner, repo),
    );
    return data;
  },

  async getSprintComparison(owner: string, repo: string) {
    const { data } = await apiClient.get<ApiResponse<SprintTrend[]>>(
      ENDPOINTS.ANALYTICS.SPRINT_COMPARISON(owner, repo),
    );
    return data;
  },

  // ── fullName-based variants (supports GitLab nested paths) ──

  async getSprintTrendsByFullName(fullName: string, limit = 10) {
    const { data } = await apiClient.get<ApiResponse<SprintTrend[]>>(
      ENDPOINTS.ANALYTICS.SPRINT_TRENDS_BY_FULL_NAME(fullName),
      { params: { limit } },
    );
    return data;
  },

  async getRiskAnalyticsByFullName(fullName: string) {
    const { data } = await apiClient.get<ApiResponse<RiskAnalytics>>(
      ENDPOINTS.ANALYTICS.RISKS_BY_FULL_NAME(fullName),
    );
    return data;
  },

  async getTeamAnalyticsByFullName(fullName: string) {
    const { data } = await apiClient.get<ApiResponse<TeamMember[]>>(
      ENDPOINTS.ANALYTICS.TEAM_BY_FULL_NAME(fullName),
    );
    return data;
  },

  async getSprintComparisonByFullName(fullName: string) {
    const { data } = await apiClient.get<ApiResponse<SprintTrend[]>>(
      ENDPOINTS.ANALYTICS.SPRINT_COMPARISON_BY_FULL_NAME(fullName),
    );
    return data;
  },
};
