import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse, RiskAlert } from '@/types';

export const riskService = {
  async getBySprintId(sprintId: string) {
    const { data } = await apiClient.get<ApiResponse<RiskAlert[]>>(
      ENDPOINTS.RISKS.BY_SPRINT(sprintId),
    );
    return data;
  },
};
