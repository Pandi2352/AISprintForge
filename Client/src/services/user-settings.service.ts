import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse, TelegramSettings } from '@/types';

export const userSettingsService = {
  async getTelegramSettings() {
    const { data } = await apiClient.get<ApiResponse<TelegramSettings>>(
      ENDPOINTS.USER_SETTINGS.TELEGRAM,
    );
    return data;
  },

  async updateTelegramSettings(payload: { botToken?: string; chatId: string }) {
    const { data } = await apiClient.put<ApiResponse<TelegramSettings>>(
      ENDPOINTS.USER_SETTINGS.TELEGRAM,
      payload,
    );
    return data;
  },

  async testTelegramConnection() {
    const { data } = await apiClient.post<ApiResponse<{ status: string; message: string }>>(
      ENDPOINTS.USER_SETTINGS.TELEGRAM_TEST,
    );
    return data;
  },
};
