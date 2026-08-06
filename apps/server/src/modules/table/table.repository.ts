import { TableStatus } from '@prisma/client';
import { prisma } from '../../config/database';

export const tableRepository = {
  async findMany(restaurantId: string, branchId?: string) {
    return await prisma.restaurantTable.findMany({
      where: {
        restaurantId,
        ...(branchId ? { branchId } : {}),
      },
      orderBy: { tableName: 'asc' },
    });
  },

  async findById(id: string) {
    return await prisma.restaurantTable.findUnique({
      where: { id },
    });
  },

  async create(data: any) {
    return await prisma.restaurantTable.create({
      data,
    });
  },

  async update(id: string, data: any) {
    return await prisma.restaurantTable.update({
      where: { id },
      data,
    });
  },

  async findActiveSession(tableId: string) {
    return await prisma.tableSession.findFirst({
      where: {
        tableId,
        status: 'Active',
      },
    });
  },

  async createSession(data: any) {
    return await prisma.tableSession.create({
      data,
    });
  },

  async updateSession(id: string, data: any) {
    return await prisma.tableSession.update({
      where: { id },
      data,
    });
  },
};
