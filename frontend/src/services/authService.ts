import apiClient from './apiClient';
import type { ApiResponse, User, LoginFormData, RegisterFormData } from '@/types';

export const authService = {
  async register(data: RegisterFormData): Promise<ApiResponse<{ user: User; token: string }>> {
    const resp = await apiClient.post('/auth/register', data);
    return resp.data;
  },

  async login(data: LoginFormData): Promise<ApiResponse<{ user: User; token: string }>> {
    const resp = await apiClient.post('/auth/login', data);
    return resp.data;
  },

  async me(): Promise<ApiResponse<{ user: User }>> {
    const resp = await apiClient.get('/auth/me');
    return resp.data;
  },

  logout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  },

  saveSession(token: string, user: User) {
    localStorage.setItem('auth_token', token);
    localStorage.setItem('auth_user', JSON.stringify(user));
  },

  getStoredUser(): User | null {
    const raw = localStorage.getItem('auth_user');
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  },

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  },
};
