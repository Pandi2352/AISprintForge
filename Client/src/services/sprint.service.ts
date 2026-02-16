import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse, Sprint, SprintDetail } from '@/types';

function normalizeSprint(raw: Sprint | (Sprint & { _id?: string })): Sprint {
  const id = (raw as { id?: string }).id || (raw as { _id?: string })._id || '';
  return {
    ...raw,
    id,
  };
}

export const sprintService = {
  async list(owner: string, repo: string) {
    const { data } = await apiClient.get<ApiResponse<Sprint[]>>(
      ENDPOINTS.SPRINTS.LIST(owner, repo),
    );
    return {
      ...data,
      data: data.data.map((item) => normalizeSprint(item)),
    };
  },

  async listByFullName(fullName: string) {
    const { data } = await apiClient.get<ApiResponse<Sprint[]>>(
      ENDPOINTS.SPRINTS.LIST_BY_FULL_NAME(fullName),
    );
    return {
      ...data,
      data: data.data.map((item) => normalizeSprint(item)),
    };
  },

  async getDetailByFullName(fullName: string, sprintId: string) {
    const { data } = await apiClient.get<ApiResponse<SprintDetail>>(
      ENDPOINTS.SPRINTS.DETAIL_BY_FULL_NAME(fullName, sprintId),
    );
    if (!data.data) return data;
    return {
      ...data,
      data: normalizeSprint(data.data as SprintDetail) as SprintDetail,
    };
  },

  async getDetail(owner: string, repo: string, sprintId: string) {
    const { data } = await apiClient.get<ApiResponse<SprintDetail>>(
      ENDPOINTS.SPRINTS.DETAIL(owner, repo, sprintId),
    );
    if (!data.data) {
      return data;
    }

    return {
      ...data,
      data: normalizeSprint(data.data as SprintDetail) as SprintDetail,
    };
  },
};
