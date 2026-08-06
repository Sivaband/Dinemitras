import { orderRepository } from './order.repository';
import { prisma } from '../../config/database';
import { socketBroadcaster } from '../../server';
import { NotFoundError, ValidationError, BusinessRuleError } from '../../errors/custom-errors';
import { OrderStatus, KOTStatus, TableStatus } from '@prisma/client';
import crypto from 'crypto';

export class OrderService {
  async getOrders(restaurantId: string, branchId?: string) {
    return await orderRepository.findMany(restaurantId, branchId);
  }

  async getOrderById(id: string, restaurantId: string) {
    const order = await orderRepository.findById(id);
    if (!order || order.restaurantId !== restaurantId) {
      throw new NotFoundError('Order not found');
    }
    return order;
  }

  async placeOrder(restaurantId: string, branchId: string, data: any) {
    const { sessionId, tableId, items, source } = data;

    // 1. Verify session exists and is active
    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, status: 'Active' },
    });
    if (!session) {
      throw new ValidationError('No active table session found');
    }

    // 2. Fetch restaurant settings for taxes/service charges
    const restSettings = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });
    if (!restSettings) {
      throw new NotFoundError('Restaurant settings not found');
    }

    const gstPercent = Number(restSettings.gstPercent || 5);
    const scPercent = Number(restSettings.serviceChargePercent || 5);

    // 3. Start Prisma transaction to place order, KOTs, and update inventory
    return await prisma.$transaction(async (tx) => {
      let subtotal = 0;

      // Map items and do calculations
      const itemDetails = [];
      for (const reqItem of items) {
        const menuItem = await tx.menuItem.findUnique({
          where: { id: reqItem.menuItemId },
          include: {
            variants: true,
          },
        });
        if (!menuItem || menuItem.restaurantId !== restaurantId) {
          throw new NotFoundError(`Menu item ${reqItem.menuItemId} not found`);
        }

        let price = Number(menuItem.price);
        let selectedVariant: any = null;

        if (reqItem.variantId) {
          const variant = menuItem.variants.find(v => v.id === reqItem.variantId);
          if (!variant) {
            throw new ValidationError(`Variant ${reqItem.variantId} not found on item`);
          }
          // The variant price is the price override, or price diff. In DineMitras types:
          // price is variant.price if present
          price = Number(variant.price);
          selectedVariant = { id: variant.id, name: variant.name, price: Number(variant.price) };
        }

        // Add addon prices
        const selectedAddons: any[] = [];
        if (reqItem.addonIds && reqItem.addonIds.length > 0) {
          const addons = await tx.menuAddon.findMany({
            where: { id: { in: reqItem.addonIds }, restaurantId },
          });
          for (const ad of addons) {
            price += Number(ad.price);
            selectedAddons.push({ id: ad.id, name: ad.name, price: Number(ad.price) });
          }
        }

        const itemSubtotal = price * reqItem.quantity;
        subtotal += itemSubtotal;

        itemDetails.push({
          id: crypto.randomUUID(),
          menuItemId: menuItem.id,
          quantity: reqItem.quantity,
          price,
          variant: selectedVariant ? selectedVariant : undefined,
          addons: selectedAddons.length > 0 ? selectedAddons : undefined,
          notes: reqItem.notes || undefined,
          status: 'pending',
        });

        // 4. Deduct inventory according to Recipe
        const recipes = await tx.recipe.findMany({
          where: { menuItemId: menuItem.id },
        });
        for (const recipe of recipes) {
          const totalQty = Number(recipe.requiredQty) * reqItem.quantity;
          const currentInv = await tx.inventory.findUnique({
            where: { id: recipe.inventoryId },
          });
          if (currentInv) {
            if (Number(currentInv.quantity) < totalQty) {
              // Log warning or throw error depending on strictness. Let's warn and deduct into negative if needed,
              // or prevent order. In restaurant SaaS, we usually allow placing order but log a warning.
              console.warn(`Low stock warning: Ingredient ${currentInv.name} short by ${totalQty - Number(currentInv.quantity)}`);
            }
            await tx.inventory.update({
              where: { id: recipe.inventoryId },
              data: {
                quantity: { decrement: totalQty },
              },
            });
            await tx.inventoryMovement.create({
              data: {
                id: crypto.randomUUID(),
                inventoryId: recipe.inventoryId,
                type: 'SALE',
                quantity: totalQty,
              },
            });
          }
        }
      }

      // Calculations
      const tax = (subtotal * gstPercent) / 100;
      const serviceCharge = (subtotal * scPercent) / 100;
      const discount = 0; // Coupons can adjust this later
      const grandTotal = subtotal + tax + serviceCharge - discount;

      const orderId = crypto.randomUUID();
      const order = await tx.order.create({
        data: {
          id: orderId,
          sessionId,
          restaurantId,
          branchId,
          tableId,
          source: source || 'Customer QR',
          status: OrderStatus.PENDING,
          subtotal,
          tax,
          discount,
          serviceCharge,
          grandTotal,
          version: 1,
        },
      });

      for (const item of itemDetails) {
        await tx.orderItem.create({
          data: {
            ...item,
            orderId,
          },
        });
      }

      // 5. Generate daily KOT number sequence
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const count = await tx.kOT.count({
        where: {
          branchId,
          createdAt: { gte: today },
        },
      });

      const kotSeq = String(count + 1).padStart(4, '0');
      const branchCode = branchId.substring(0, 3).toUpperCase();
      const kotNumber = `${branchCode}-KOT-${kotSeq}`;

      const kotId = crypto.randomUUID();
      await tx.kOT.create({
        data: {
          id: kotId,
          orderId,
          restaurantId,
          branchId,
          kotNumber,
          status: KOTStatus.PENDING,
        },
      });

      for (const item of itemDetails) {
        await tx.kOTItem.create({
          data: {
            id: crypto.randomUUID(),
            kotId,
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            status: KOTStatus.PENDING,
          },
        });
      }

      // Notify branch/kitchen room via real-time sockets
      socketBroadcaster.emitToRoom(branchId, 'new-kot', { orderId, kotId, kotNumber });
      socketBroadcaster.emitToRoom(tableId, 'order-updated', { orderId, status: OrderStatus.PENDING });

      return order;
    });
  }

  async updateKOTItemStatus(kotItemId: string, status: KOTStatus, restaurantId: string) {
    const kotItem = await prisma.kOTItem.findUnique({
      where: { id: kotItemId },
      include: {
        kot: true,
      },
    });

    if (!kotItem || kotItem.kot.restaurantId !== restaurantId) {
      throw new NotFoundError('KOT item not found');
    }

    const updates: any = { status };
    const now = new Date();

    if (status === KOTStatus.PREPARING) {
      updates.preparingAt = now;
    } else if (status === KOTStatus.READY) {
      updates.readyAt = now;
    } else if (status === KOTStatus.SERVED) {
      updates.servedAt = now;
    }

    const updated = await prisma.kOTItem.update({
      where: { id: kotItemId },
      data: updates,
    });

    // If all items in KOT are ready/served, update the root KOT status
    const siblingItems = await prisma.kOTItem.findMany({
      where: { kotId: kotItem.kotId },
    });

    const allMatchedStatus = siblingItems.every(item => item.status === status);
    if (allMatchedStatus) {
      await prisma.kOT.update({
        where: { id: kotItem.kotId },
        data: { status },
      });
      socketBroadcaster.emitToRoom(kotItem.kot.branchId, 'kot-status-updated', { kotId: kotItem.kotId, status });
    }

    return updated;
  }
}
