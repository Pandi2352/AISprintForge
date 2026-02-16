import { apiClient, ENDPOINTS } from '@/api';
import type { ApiResponse, AuthSession } from '@/types';

export const authService = {
  async login(email: string, password: string) {
    const { data } = await apiClient.post<ApiResponse<AuthSession>>(
      ENDPOINTS.AUTH.LOGIN,
      { email, password },
    );
    return data;
  },

  async register(name: string, email: string, password: string) {
    const { data } = await apiClient.post<ApiResponse<AuthSession>>(
      ENDPOINTS.AUTH.REGISTER,
      { name, email, password },
    );
    return data;
  },

  async refresh(refreshToken: string) {
    const { data } = await apiClient.post<ApiResponse<AuthSession>>(
      ENDPOINTS.AUTH.REFRESH,
      { refreshToken },
    );
    return data;
  },

  async me() {
    const { data } = await apiClient.get<ApiResponse<AuthSession['user']>>(ENDPOINTS.AUTH.ME);
    return data;
  },

  async logout() {
    const { data } = await apiClient.post<ApiResponse<null>>(ENDPOINTS.AUTH.LOGOUT);
    return data;
  },
};
