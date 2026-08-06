import { apiRequest } from './apiClient';

export const paymentApi = {
  async processPayment(data: any, restaurantId?: string, branchId?: string) {
    return await apiRequest('/payments', {
      method: 'POST',
      body: JSON.stringify({ ...data, restaurantId, branchId }),
    });
  },

  async getPayments(sessionId: string) {
    return await apiRequest(`/payments/session/${sessionId}`);
  },
};
