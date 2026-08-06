import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { InventoryService } from './inventory.service';
import { AuthorizationError } from '../../errors/custom-errors';

const service = new InventoryService();

export class InventoryController {
  async getInventory(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('Restaurant context missing');
      }
      const inventory = await service.getInventory(restaurantId);
      res.status(200).json(inventory);
    } catch (e) {
      next(e);
    }
  }

  async createIngredient(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('Restaurant context missing');
      }
      const ingredient = await service.createIngredient(restaurantId, req.body);
      res.status(201).json(ingredient);
    } catch (e) {
      next(e);
    }
  }

  async adjustStock(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      const userId = req.user?.id;
      if (!restaurantId) {
        throw new AuthorizationError('Restaurant context missing');
      }
      const result = await service.adjustStock(restaurantId, {
        ...req.body,
        userId,
      });
      res.status(200).json(result);
    } catch (e) {
      next(e);
    }
  }
}
