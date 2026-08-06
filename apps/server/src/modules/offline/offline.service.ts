import { offlineRepository } from './offline.repository';
import { prisma } from '../../config/database';
import { OrderStatus, PaymentStatus } from '@prisma/client';
import crypto from 'crypto';

export class OfflineService {
  async syncOrders(restaurantId: string, branchId: string, orders: any[]) {
    const syncedIds: string[] = [];

    for (const ord of orders) {
      const { offlineUuid, tableId, sessionId, items, source, createdAt } = ord;

      const exists = await offlineRepository.orderExists(offlineUuid);
      if (exists) {
        syncedIds.push(offlineUuid);
        continue;
      }

      await prisma.$transaction(async (tx) => {
        let subtotal = 0;
        const itemDetails = [];

        for (const it of items) {
          const menuItem = await tx.menuItem.findUnique({
            where: { id: it.menuItemId },
          });
          const price = menuItem ? Number(menuItem.price) : 0;
          subtotal += price * it.quantity;

          itemDetails.push({
            id: crypto.randomUUID(),
            menuItemId: it.menuItemId,
            quantity: it.quantity,
            price,
            variant: it.variantId ? { id: it.variantId } : undefined,
            addons: it.addonIds ? it.addonIds : undefined,
            notes: it.notes || undefined,
            status: 'completed',
          });
        }

        const tax = subtotal * 0.05;
        const grandTotal = subtotal + tax;

        await tx.order.create({
          data: {
            id: offlineUuid,
            sessionId,
            restaurantId,
            branchId,
            tableId,
            source: source || 'Offline POS',
            status: OrderStatus.COMPLETED,
            subtotal,
            tax,
            grandTotal,
            createdAt: new Date(createdAt),
            version: 1,
          },
        });

        for (const item of itemDetails) {
          await tx.orderItem.create({
            data: {
              ...item,
              orderId: offlineUuid,
            },
          });
        }
      });

      syncedIds.push(offlineUuid);
    }

    return { success: true, syncedIds };
  }

  async syncPayments(restaurantId: string, branchId: string, payments: any[]) {
    const syncedIds: string[] = [];

    for (const pay of payments) {
      const { offlineUuid, sessionId, billNumber, amount, method, transactionId, paidAt } = pay;

      const exists = await offlineRepository.paymentExists(offlineUuid);
      if (exists) {
        syncedIds.push(offlineUuid);
        continue;
      }

      await prisma.$transaction(async (tx) => {
        await tx.paymentTransaction.create({
          data: {
            id: offlineUuid,
            sessionId,
            restaurantId,
            branchId,
            billNumber,
            amount: Number(amount),
            method,
            transactionId: transactionId || null,
            status: PaymentStatus.PAID,
            createdAt: new Date(paidAt),
          },
        });

        await tx.tableSession.update({
          where: { id: sessionId },
          data: {
            paymentStatus: PaymentStatus.PAID,
            status: 'Completed',
            endedAt: new Date(paidAt),
          },
        });
      });

      syncedIds.push(offlineUuid);
    }

    return { success: true, syncedIds };
  }
}
