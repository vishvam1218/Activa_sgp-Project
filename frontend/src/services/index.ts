import apiClient from './apiClient';

export const notificationService = {
  async list(unreadOnly = false) {
    const resp = await apiClient.get('/notifications', { params: unreadOnly ? { unread: true } : {} });
    return resp.data;
  },

  async markRead(id: number) {
    const resp = await apiClient.patch(`/notifications/${id}/read`);
    return resp.data;
  },

  async markAllRead() {
    const resp = await apiClient.post('/notifications/read-all');
    return resp.data;
  },

  async delete(id: number) {
    const resp = await apiClient.delete(`/notifications/${id}`);
    return resp.data;
  },
};

export const searchService = {
  async search(query: string) {
    const resp = await apiClient.get('/search', { params: { q: query } });
    return resp.data;
  },

  async history() {
    const resp = await apiClient.get('/search/history');
    return resp.data;
  },
};

export const compareService = {
  async compare(docAId: number, docBId: number) {
    const resp = await apiClient.post('/compare', {
      document_a_id: docAId,
      document_b_id: docBId,
    });
    return resp.data;
  },

  async history() {
    const resp = await apiClient.get('/compare/history');
    return resp.data;
  },
};

export const analyticsService = {
  async dashboard() {
    const resp = await apiClient.get('/analytics/dashboard');
    return resp.data;
  },

  async tasks() {
    const resp = await apiClient.get('/analytics/tasks');
    return resp.data;
  },

  async documents() {
    const resp = await apiClient.get('/analytics/documents');
    return resp.data;
  },
};

export const userService = {
  async updateProfile(data: { name?: string; email?: string; role?: string }) {
    const resp = await apiClient.put('/users/profile', data);
    return resp.data;
  },

  async changePassword(data: {
    current_password: string;
    new_password: string;
    confirm_password: string;
  }) {
    const resp = await apiClient.put('/users/password', data);
    return resp.data;
  },
};
