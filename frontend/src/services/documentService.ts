import apiClient from './apiClient';
import type { ApiResponse, Document, ActionItem, AnalysisResult } from '@/types';

export const documentService = {
  async list(page = 1, perPage = 20) {
    const resp = await apiClient.get('/documents', { params: { page, per_page: perPage } });
    return resp.data;
  },

  async get(id: number): Promise<ApiResponse<Document>> {
    const resp = await apiClient.get(`/documents/${id}`);
    return resp.data;
  },

  async upload(file: File): Promise<ApiResponse<{ document: Document; duplicate_detected?: boolean; existing_document?: Document; similar_documents?: any[] }>> {
    const formData = new FormData();
    formData.append('file', file);
    const resp = await apiClient.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return resp.data;
  },

  async analyze(id: number): Promise<ApiResponse<AnalysisResult>> {
    const resp = await apiClient.post(`/documents/${id}/analyze`);
    return resp.data;
  },

  async getActions(id: number): Promise<ApiResponse<{ action_items: ActionItem[] }>> {
    const resp = await apiClient.get(`/documents/${id}/actions`);
    return resp.data;
  },

  async getSource(id: number, page?: number) {
    const resp = await apiClient.get(`/documents/${id}/source`, { params: page ? { page } : {} });
    return resp.data;
  },

  async delete(id: number): Promise<ApiResponse> {
    const resp = await apiClient.delete(`/documents/${id}`);
    return resp.data;
  },

  getFileUrl(id: number): string {
    const token = localStorage.getItem('auth_token') || '';
    return `/api/documents/${id}/file?token=${encodeURIComponent(token)}`;
  },

  async getSyllabusTaskSheet(id: number) {
    const resp = await apiClient.get(`/documents/${id}/syllabus`);
    return resp.data;
  },

  async importSyllabusTasks(id: number, tasks?: any[]) {
    const resp = await apiClient.post(`/documents/${id}/import-syllabus-tasks`, { tasks });
    return resp.data;
  },
};
