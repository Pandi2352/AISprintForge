import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse, Repo, SyncRun } from '@/types';

export const repoService = {
  async list() {
    const { data } = await apiClient.get<ApiResponse<Repo[]>>(ENDPOINTS.REPOS.BASE);
    return data;
  },

  async getByOwner(owner: string, repo: string) {
    const { data } = await apiClient.get<ApiResponse<Repo>>(
      ENDPOINTS.REPOS.BY_OWNER(owner, repo),
    );
    return data;
  },

  async sync(owner: string, repo: string) {
    const { data } = await apiClient.post<ApiResponse<SyncRun>>(
      ENDPOINTS.SYNC.TRIGGER(owner, repo),
    );
    return data;
  },

  async getSyncStatus(syncId: string) {
    const { data } = await apiClient.get<ApiResponse<SyncRun>>(
      ENDPOINTS.SYNC.STATUS(syncId),
    );
    return data;
  },
};
