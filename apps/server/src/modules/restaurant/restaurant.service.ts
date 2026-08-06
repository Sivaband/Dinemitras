import { restaurantRepository } from './restaurant.repository';
import { NotFoundError } from '../../errors/custom-errors';
import crypto from 'crypto';

export class RestaurantService {
  async getRestaurant(id: string) {
    const restaurant = await restaurantRepository.findById(id);
    if (!restaurant) {
      throw new NotFoundError('Restaurant not found');
    }
    return restaurant;
  }

  async updateRestaurant(id: string, data: any) {
    return await restaurantRepository.updateRestaurant(id, data);
  }

  async getBranches(restaurantId: string) {
    return await restaurantRepository.findBranchesByRestaurant(restaurantId);
  }

  async createBranch(restaurantId: string, data: any) {
    const id = data.id || crypto.randomUUID();
    return await restaurantRepository.createBranch({
      ...data,
      id,
      restaurantId,
    });
  }

  async updateBranch(branchId: string, restaurantId: string, data: any) {
    const branch = await restaurantRepository.findBranchById(branchId);
    if (!branch || branch.restaurantId !== restaurantId) {
      throw new NotFoundError('Branch not found or does not belong to this restaurant');
    }
    return await restaurantRepository.updateBranch(branchId, data);
  }
}
