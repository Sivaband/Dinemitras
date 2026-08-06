import { apiRequest } from './apiClient';

export const restaurantApi = {
  async getMyRestaurant() {
    return await apiRequest('/restaurants/me');
  },

  async updateMyRestaurant(data: any) {
    return await apiRequest('/restaurants/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async getBranches() {
    return await apiRequest('/restaurants/branches');
  },

  async createBranch(data: any) {
    return await apiRequest('/restaurants/branches', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateBranch(branchId: string, data: any) {
    return await apiRequest(`/restaurants/branches/${branchId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};
