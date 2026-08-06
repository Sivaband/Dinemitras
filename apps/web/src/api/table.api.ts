import { apiRequest } from './apiClient';

export const tableApi = {
  async getTables(branchId?: string) {
    const query = branchId ? `?branchId=${branchId}` : '';
    return await apiRequest(`/tables${query}`);
  },

  async createTable(data: any) {
    return await apiRequest('/tables', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateTable(tableId: string, data: any) {
    return await apiRequest(`/tables/${tableId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async getActiveSession(tableId: string) {
    return await apiRequest(`/tables/${tableId}/session`);
  },

  async startSession(tableId: string, data: any) {
    return await apiRequest(`/tables/${tableId}/session`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async endSession(tableId: string) {
    return await apiRequest(`/tables/${tableId}/session/end`, {
      method: 'POST',
    });
  },
};
