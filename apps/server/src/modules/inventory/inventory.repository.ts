import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';

export const inventoryRepository = {
  async findMany(restaurantId: string) {
    return await prisma.inventory.findMany({
      where: { restaurantId },
      include: {
        movements: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });
  },

  async findById(id: string) {
    return await prisma.inventory.findUnique({
      where: { id },
    });
  },

  async create(data: any) {
    return await prisma.inventory.create({
      data,
    });
  },

  async updateStock(tx: Prisma.TransactionClient, id: string, quantityChange: number) {
    return await tx.inventory.update({
      where: { id },
      data: {
        quantity: { increment: quantityChange },
      },
    });
  },

  async createMovement(tx: Prisma.TransactionClient, data: any) {
    return await tx.inventoryMovement.create({
      data,
    });
  },
};
