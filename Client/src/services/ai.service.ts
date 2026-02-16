import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse, GenerateRequest, GenerateResponse, AiDocument } from '@/types';

export const aiService = {
  async generateSprintSummary(req: GenerateRequest) {
    const { data } = await apiClient.post<ApiResponse<GenerateResponse>>(
      ENDPOINTS.AI.SPRINT_SUMMARY,
      req,
    );
    return data;
  },

  async generateReleaseNotes(req: GenerateRequest) {
    const { data } = await apiClient.post<ApiResponse<GenerateResponse>>(
      ENDPOINTS.AI.RELEASE_NOTES,
      req,
    );
    return data;
  },

  async generateTechNotes(req: GenerateRequest) {
    const { data } = await apiClient.post<ApiResponse<GenerateResponse>>(
      ENDPOINTS.AI.TECH_NOTES,
      req,
    );
    return data;
  },

  async generateMergeActivity(req: GenerateRequest) {
    const { data } = await apiClient.post<ApiResponse<GenerateResponse>>(
      ENDPOINTS.AI.MERGE_ACTIVITY,
      req,
    );
    return data;
  },

  async regenerateDocument(docId: string) {
    const { data } = await apiClient.post<ApiResponse<GenerateResponse>>(
      ENDPOINTS.AI.REGENERATE_DOCUMENT(docId),
    );
    return data;
  },

  async getDocuments(sprintId: string) {
    const { data } = await apiClient.get<ApiResponse<AiDocument[]>>(
      ENDPOINTS.DOCUMENTS.BY_SPRINT(sprintId),
    );
    return data;
  },
};
