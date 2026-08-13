import apiClient from './apiClient';
import type { ApiResponse, ActionItem, TaskFormData } from '@/types';

export const taskService = {
  async list(params?: {
    status?: string;
    priority?: string;
    document_id?: number;
    sort?: string;
    page?: number;
    per_page?: number;
  }) {
    const resp = await apiClient.get('/tasks', { params });
    return resp.data;
  },

  async create(data: TaskFormData): Promise<ApiResponse<ActionItem>> {
    const resp = await apiClient.post('/tasks', data);
    return resp.data;
  },

  async get(id: number): Promise<ApiResponse<ActionItem>> {
    const resp = await apiClient.get(`/tasks/${id}`);
    return resp.data;
  },

  async update(id: number, data: Partial<TaskFormData & { status: string }>): Promise<ApiResponse<ActionItem>> {
    const resp = await apiClient.put(`/tasks/${id}`, data);
    return resp.data;
  },

  async updateStatus(id: number, status: string): Promise<ApiResponse<ActionItem>> {
    const resp = await apiClient.patch(`/tasks/${id}/status`, { status });
    return resp.data;
  },

  async delete(id: number): Promise<ApiResponse> {
    const resp = await apiClient.delete(`/tasks/${id}`);
    return resp.data;
  },

  async getCalendar(year: number, month: number) {
    const resp = await apiClient.get('/tasks/calendar', { params: { year, month } });
    return resp.data;
  },
};
