import { inventoryRepository } from './inventory.repository';
import { prisma } from '../../config/database';
import { NotFoundError, ValidationError } from '../../errors/custom-errors';
import crypto from 'crypto';
import { InventoryMovementType } from '@prisma/client';

export class InventoryService {
  async getInventory(restaurantId: string) {
    return await inventoryRepository.findMany(restaurantId);
  }

  async createIngredient(restaurantId: string, data: any) {
    const id = data.id || crypto.randomUUID();
    return await inventoryRepository.create({
      id,
      restaurantId,
      name: data.name,
      quantity: data.quantity || 0,
      unit: data.unit,
      minimumStock: data.minimumStock || 0,
    });
  }

  async adjustStock(restaurantId: string, data: any) {
    const { inventoryId, type, quantity, userId } = data;

    const ingredient = await inventoryRepository.findById(inventoryId);
    if (!ingredient || ingredient.restaurantId !== restaurantId) {
      throw new NotFoundError('Ingredient not found');
    }

    let change = Number(quantity);
    if (type === 'SALE' || type === 'WASTAGE') {
      change = -change;
    }

    return await prisma.$transaction(async (tx) => {
      const updated = await inventoryRepository.updateStock(tx, inventoryId, change);

      await inventoryRepository.createMovement(tx, {
        id: crypto.randomUUID(),
        inventoryId,
        type: type as InventoryMovementType,
        quantity: Number(quantity),
        userId: userId || null,
      });

      return updated;
    });
  }
}
