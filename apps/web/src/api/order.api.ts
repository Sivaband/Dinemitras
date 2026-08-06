import { apiRequest } from './apiClient';

export const orderApi = {
  async getOrders(restaurantId?: string, branchId?: string) {
    const params = new URLSearchParams();
    if (restaurantId) params.append('restaurantId', restaurantId);
    if (branchId) params.append('branchId', branchId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return await apiRequest(`/orders${query}`);
  },

  async getOrderById(id: string, restaurantId?: string) {
    const query = restaurantId ? `?restaurantId=${restaurantId}` : '';
    return await apiRequest(`/orders/${id}${query}`);
  },

  async placeOrder(data: any, restaurantId?: string, branchId?: string) {
    const params = new URLSearchParams();
    if (restaurantId) params.append('restaurantId', restaurantId);
    if (branchId) params.append('branchId', branchId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return await apiRequest(`/orders${query}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateKOTItemStatus(itemId: string, status: string) {
    return await apiRequest(`/orders/kot-items/${itemId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },
};
