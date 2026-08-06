import { menuRepository } from './menu.repository';
import { NotFoundError } from '../../errors/custom-errors';
import crypto from 'crypto';

export class MenuService {
  async getCategories(restaurantId: string) {
    return await menuRepository.findCategories(restaurantId);
  }

  async createCategory(restaurantId: string, data: any) {
    const id = data.id || crypto.randomUUID();
    return await menuRepository.createCategory({
      ...data,
      id,
      restaurantId,
    });
  }

  async getItems(restaurantId: string, categoryId?: string) {
    return await menuRepository.findItems(restaurantId, categoryId);
  }

  async getItemById(id: string, restaurantId: string) {
    const item = await menuRepository.findItemById(id);
    if (!item || item.restaurantId !== restaurantId) {
      throw new NotFoundError('Menu item not found');
    }
    return item;
  }

  async createItem(restaurantId: string, data: any) {
    const id = data.id || crypto.randomUUID();
    const { variants, ...itemData } = data;

    const menuItem = await menuRepository.createItem({
      ...itemData,
      id,
      restaurantId,
    });

    if (variants && Array.isArray(variants)) {
      for (const variant of variants) {
        await menuRepository.createVariant({
          id: variant.id || crypto.randomUUID(),
          menuItemId: id,
          name: variant.name,
          price: variant.price,
        });
      }
    }

    return await this.getItemById(id, restaurantId);
  }

  async updateItem(id: string, restaurantId: string, data: any) {
    await this.getItemById(id, restaurantId);
    return await menuRepository.updateItem(id, data);
  }

  async deleteItem(id: string, restaurantId: string) {
    await this.getItemById(id, restaurantId);
    return await menuRepository.deleteItem(id);
  }

  async createAddon(restaurantId: string, data: any) {
    const id = data.id || crypto.randomUUID();
    return await menuRepository.createAddon({
      ...data,
      id,
      restaurantId,
    });
  }

  async getAddons(restaurantId: string) {
    return await menuRepository.findAddons(restaurantId);
  }
}
