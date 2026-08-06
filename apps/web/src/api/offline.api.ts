import { apiRequest } from './apiClient';

export const offlineApi = {
  async syncOrders(orders: any[]) {
    return await apiRequest('/offline/orders/sync', {
      method: 'POST',
      body: JSON.stringify({ orders }),
    });
  },

  async syncPayments(payments: any[]) {
    return await apiRequest('/offline/payments/sync', {
      method: 'POST',
      body: JSON.stringify({ payments }),
    });
  },
};
