import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse, GitHubIssue, GitHubPullRequest, Milestone, DashboardSummary, ChatReportResponse } from '@/types';

export const projectService = {
  async getIssues(fullName: string, state?: string) {
    const { data } = await apiClient.get<ApiResponse<GitHubIssue[]>>(
      ENDPOINTS.PROJECT.ISSUES(fullName, state),
    );
    return data;
  },

  async getPullRequests(fullName: string, state?: string) {
    const { data } = await apiClient.get<ApiResponse<GitHubPullRequest[]>>(
      ENDPOINTS.PROJECT.PULL_REQUESTS(fullName, state),
    );
    return data;
  },

  async getMilestones(fullName: string, state?: string) {
    const { data } = await apiClient.get<ApiResponse<Milestone[]>>(
      ENDPOINTS.PROJECT.MILESTONES(fullName, state),
    );
    return data;
  },

  async getSummary(fullName: string) {
    const { data } = await apiClient.get<ApiResponse<DashboardSummary>>(
      ENDPOINTS.PROJECT.SUMMARY(fullName),
    );
    return data;
  },

  async generateChatReport(payload: { query: string; fullName: string }) {
    const { data } = await apiClient.post<ApiResponse<ChatReportResponse>>(
      ENDPOINTS.PROJECT.CHAT_REPORT,
      payload,
    );
    return data;
  },

  async sendChatReportToTelegram(payload: { content: string; title: string }) {
    const { data } = await apiClient.post<ApiResponse<{ url: string; messageCount: number }>>(
      ENDPOINTS.PROJECT.CHAT_REPORT_TELEGRAM,
      payload,
    );
    return data;
  },
};
