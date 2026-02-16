import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse } from '@/types';
import type {
  CreateIntegrationPayload,
  CreateMappingPayload,
  IntegrationConnection,
  IntegrationHealth,
  IntegrationMapping,
  IntegrationOrg,
  IntegrationRepoListResponse,
  IntegrationRepository,
  IntegrationSyncHistory,
  IntegrationSyncRun,
  IntegrationSyncSchedule,
  IntegrationSyncWorkerHealth,
  SaveSelectedReposPayload,
  UpdateSyncSchedulePayload,
} from '@/types/integration';

export const integrationService = {
  async list() {
    const { data } = await apiClient.get<ApiResponse<IntegrationConnection[]>>(
      ENDPOINTS.INTEGRATIONS.BASE,
    );
    return data;
  },

  async health() {
    const { data } = await apiClient.get<ApiResponse<IntegrationHealth>>(
      ENDPOINTS.INTEGRATIONS.HEALTH,
    );
    return data;
  },

  async getById(integrationId: string) {
    const { data } = await apiClient.get<ApiResponse<IntegrationConnection>>(
      ENDPOINTS.INTEGRATIONS.BY_ID(integrationId),
    );
    return data;
  },

  async create(payload: CreateIntegrationPayload) {
    const { data } = await apiClient.post<ApiResponse<IntegrationConnection>>(
      ENDPOINTS.INTEGRATIONS.BASE,
      payload,
    );
    return data;
  },

  async update(integrationId: string, payload: Partial<CreateIntegrationPayload> & { status?: string }) {
    const { data } = await apiClient.patch<ApiResponse<IntegrationConnection>>(
      ENDPOINTS.INTEGRATIONS.BY_ID(integrationId),
      payload,
    );
    return data;
  },

  async remove(integrationId: string) {
    const { data } = await apiClient.delete<ApiResponse<{ id: string; deleted: boolean }>>(
      ENDPOINTS.INTEGRATIONS.BY_ID(integrationId),
    );
    return data;
  },

  async listOrgs(integrationId: string) {
    const { data } = await apiClient.get<ApiResponse<IntegrationOrg[]>>(
      ENDPOINTS.INTEGRATIONS.ORGS(integrationId),
    );
    return data;
  },

  async listRepos(
    integrationId: string,
    params?: { org?: string; search?: string; page?: number; limit?: number },
  ) {
    const { data } = await apiClient.get<ApiResponse<IntegrationRepoListResponse>>(
      ENDPOINTS.INTEGRATIONS.REPOS(integrationId),
      { params },
    );
    return data;
  },

  async saveRepos(integrationId: string, payload: SaveSelectedReposPayload) {
    const { data } = await apiClient.post<ApiResponse<IntegrationRepository[]>>(
      ENDPOINTS.INTEGRATIONS.REPOS(integrationId),
      payload,
    );
    return data;
  },

  async listSelectedRepos(integrationId: string) {
    const { data } = await apiClient.get<ApiResponse<IntegrationRepository[]>>(
      ENDPOINTS.INTEGRATIONS.SELECTED_REPOS(integrationId),
    );
    return data;
  },

  async listSourceLabels(integrationId: string) {
    const { data } = await apiClient.get<ApiResponse<string[]>>(
      ENDPOINTS.INTEGRATIONS.LABELS(integrationId),
    );
    return data;
  },

  async listMappings(integrationId: string) {
    const { data } = await apiClient.get<ApiResponse<IntegrationMapping[]>>(
      ENDPOINTS.INTEGRATIONS.MAPPINGS(integrationId),
    );
    return data;
  },

  async autoDetectMappings(integrationId: string) {
    const { data } = await apiClient.post<ApiResponse<IntegrationMapping[]>>(
      ENDPOINTS.INTEGRATIONS.AUTO_DETECT_MAPPINGS(integrationId),
    );
    return data;
  },

  async createMapping(integrationId: string, payload: CreateMappingPayload) {
    const { data } = await apiClient.post<ApiResponse<IntegrationMapping>>(
      ENDPOINTS.INTEGRATIONS.MAPPINGS(integrationId),
      payload,
    );
    return data;
  },

  async updateMapping(
    integrationId: string,
    mappingId: string,
    payload: Partial<CreateMappingPayload>,
  ) {
    const { data } = await apiClient.patch<ApiResponse<IntegrationMapping>>(
      ENDPOINTS.INTEGRATIONS.MAPPING_BY_ID(integrationId, mappingId),
      payload,
    );
    return data;
  },

  async deleteMapping(integrationId: string, mappingId: string) {
    const { data } = await apiClient.delete<ApiResponse<{ id: string; deleted: boolean }>>(
      ENDPOINTS.INTEGRATIONS.MAPPING_BY_ID(integrationId, mappingId),
    );
    return data;
  },

  async getSyncSchedule(integrationId: string) {
    const { data } = await apiClient.get<ApiResponse<IntegrationSyncSchedule>>(
      ENDPOINTS.INTEGRATIONS.SYNC_SCHEDULE(integrationId),
    );
    return data;
  },

  async updateSyncSchedule(integrationId: string, payload: UpdateSyncSchedulePayload) {
    const { data } = await apiClient.put<ApiResponse<IntegrationSyncSchedule>>(
      ENDPOINTS.INTEGRATIONS.SYNC_SCHEDULE(integrationId),
      payload,
    );
    return data;
  },

  async triggerSync(integrationId: string) {
    const { data } = await apiClient.post<ApiResponse<IntegrationSyncRun>>(
      ENDPOINTS.INTEGRATIONS.SYNC_TRIGGER(integrationId),
    );
    return data;
  },

  async getSyncStatus(integrationId: string) {
    const { data } = await apiClient.get<ApiResponse<IntegrationSyncRun | null>>(
      ENDPOINTS.INTEGRATIONS.SYNC_STATUS(integrationId),
    );
    return data;
  },

  async getSyncHistory(
    integrationId: string,
    params?: { page?: number; limit?: number },
  ) {
    const { data } = await apiClient.get<ApiResponse<IntegrationSyncHistory>>(
      ENDPOINTS.INTEGRATIONS.SYNC_HISTORY(integrationId),
      { params },
    );
    return data;
  },

  async getSyncWorkerHealth() {
    const { data } = await apiClient.get<ApiResponse<IntegrationSyncWorkerHealth>>(
      ENDPOINTS.INTEGRATIONS.SYNC_WORKER_HEALTH,
    );
    return data;
  },
};
