import { prisma } from '../../config/database';

export const menuRepository = {
  async findCategories(restaurantId: string) {
    return await prisma.menuCategory.findMany({
      where: { restaurantId },
      orderBy: { sortOrder: 'asc' },
    });
  },

  async createCategory(data: any) {
    return await prisma.menuCategory.create({
      data,
    });
  },

  async findItems(restaurantId: string, categoryId?: string) {
    return await prisma.menuItem.findMany({
      where: {
        restaurantId,
        ...(categoryId ? { categoryId } : {}),
      },
      include: {
        variants: true,
      },
    });
  },

  async findItemById(id: string) {
    return await prisma.menuItem.findUnique({
      where: { id },
      include: {
        variants: true,
      },
    });
  },

  async createItem(data: any) {
    return await prisma.menuItem.create({
      data,
    });
  },

  async updateItem(id: string, data: any) {
    return await prisma.menuItem.update({
      where: { id },
      data,
    });
  },

  async deleteItem(id: string) {
    return await prisma.menuItem.delete({
      where: { id },
    });
  },

  async createVariant(data: any) {
    return await prisma.menuVariant.create({
      data,
    });
  },

  async createAddon(data: any) {
    return await prisma.menuAddon.create({
      data,
    });
  },

  async findAddons(restaurantId: string) {
    return await prisma.menuAddon.findMany({
      where: { restaurantId },
    });
  },
};
