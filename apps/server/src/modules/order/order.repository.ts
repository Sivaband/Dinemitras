import { OrderStatus, KOTStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/database';

export const orderRepository = {
  async findMany(restaurantId: string, branchId?: string) {
    return await prisma.order.findMany({
      where: {
        restaurantId,
        ...(branchId ? { branchId } : {}),
        isDeleted: false,
      },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        kots: {
          include: {
            items: {
              include: {
                menuItem: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async findById(id: string) {
    return await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            menuItem: true,
          },
        },
        kots: {
          include: {
            items: {
              include: {
                menuItem: true,
              },
            },
          },
        },
      },
    });
  },

  async createOrder(tx: Prisma.TransactionClient, data: any) {
    return await tx.order.create({
      data: {
        id: data.id,
        sessionId: data.sessionId,
        restaurantId: data.restaurantId,
        branchId: data.branchId,
        tableId: data.tableId,
        source: data.source || 'Customer QR',
        status: data.status || OrderStatus.PENDING,
        subtotal: data.subtotal,
        tax: data.tax,
        discount: data.discount,
        serviceCharge: data.serviceCharge,
        grandTotal: data.grandTotal,
        version: 1,
      },
    });
  },

  async createOrderItem(tx: Prisma.TransactionClient, data: any) {
    return await tx.orderItem.create({
      data,
    });
  },

  async createKOT(tx: Prisma.TransactionClient, data: any) {
    return await tx.kOT.create({
      data: {
        id: data.id,
        orderId: data.orderId,
        restaurantId: data.restaurantId,
        branchId: data.branchId,
        kotNumber: data.kotNumber,
        status: KOTStatus.PENDING,
      },
    });
  },

  async createKOTItem(tx: Prisma.TransactionClient, data: any) {
    return await tx.kOTItem.create({
      data,
    });
  },

  async updateOrder(tx: Prisma.TransactionClient, id: string, version: number, data: any) {
    return await tx.order.update({
      where: {
        id,
        version,
      },
      data: {
        ...data,
        version: { increment: 1 },
      },
    });
  },

  async updateKOTItem(id: string, data: any) {
    return await prisma.kOTItem.update({
      where: { id },
      data,
    });
  },

  async findKOTById(id: string) {
    return await prisma.kOT.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });
  },

  async updateKOTStatus(id: string, status: KOTStatus) {
    return await prisma.kOT.update({
      where: { id },
      data: { status },
    });
  },

  async countKOTsToday(branchId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return await prisma.kOT.count({
      where: {
        branchId,
        createdAt: { gte: today },
      },
    });
  },
};
