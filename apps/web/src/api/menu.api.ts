import { apiRequest } from './apiClient';

export const menuApi = {
  async getCategories(restaurantId?: string) {
    const query = restaurantId ? `?restaurantId=${restaurantId}` : '';
    return await apiRequest(`/menus/categories${query}`);
  },

  async createCategory(data: any) {
    return await apiRequest('/menus/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getItems(restaurantId?: string, categoryId?: string) {
    const params = new URLSearchParams();
    if (restaurantId) params.append('restaurantId', restaurantId);
    if (categoryId) params.append('categoryId', categoryId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return await apiRequest(`/menus/items${query}`);
  },

  async getItemById(itemId: string, restaurantId?: string) {
    const query = restaurantId ? `?restaurantId=${restaurantId}` : '';
    return await apiRequest(`/menus/items/${itemId}${query}`);
  },

  async createItem(data: any) {
    return await apiRequest('/menus/items', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateItem(itemId: string, data: any) {
    return await apiRequest(`/menus/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteItem(itemId: string) {
    return await apiRequest(`/menus/items/${itemId}`, {
      method: 'DELETE',
    });
  },

  async getAddons(restaurantId?: string) {
    const query = restaurantId ? `?restaurantId=${restaurantId}` : '';
    return await apiRequest(`/menus/addons${query}`);
  },

  async createAddon(data: any) {
    return await apiRequest('/menus/addons', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
};
