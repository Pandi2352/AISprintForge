import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse, PublishRequest, PublishResponse } from '@/types';

export const publishService = {
  async publish(sprintId: string, req: PublishRequest) {
    const { data } = await apiClient.post<ApiResponse<PublishResponse>>(
      ENDPOINTS.PUBLISH.EXECUTE(sprintId),
      req,
    );
    return data;
  },
};
