import { prisma } from '../../config/database';

export const restaurantRepository = {
  async findById(id: string) {
    return await prisma.restaurant.findUnique({
      where: { id },
    });
  },

  async updateRestaurant(id: string, data: any) {
    return await prisma.restaurant.update({
      where: { id },
      data,
    });
  },

  async findBranchesByRestaurant(restaurantId: string) {
    return await prisma.branch.findMany({
      where: { restaurantId },
    });
  },

  async findBranchById(id: string) {
    return await prisma.branch.findUnique({
      where: { id },
    });
  },

  async createBranch(data: any) {
    return await prisma.branch.create({
      data,
    });
  },

  async updateBranch(id: string, data: any) {
    return await prisma.branch.update({
      where: { id },
      data,
    });
  },
};
