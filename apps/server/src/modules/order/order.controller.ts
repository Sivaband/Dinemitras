import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { OrderService } from './order.service';
import { AuthorizationError } from '../../errors/custom-errors';

const service = new OrderService();

export class OrderController {
  async getOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId || (req.query.restaurantId as string);
      const branchId = req.user?.branchId || (req.query.branchId as string);
      if (!restaurantId) {
        throw new AuthorizationError('Restaurant context missing');
      }
      const orders = await service.getOrders(restaurantId, branchId);
      res.status(200).json(orders);
    } catch (e) {
      next(e);
    }
  }

  async getOrderById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId || (req.query.restaurantId as string);
      if (!restaurantId) {
        throw new AuthorizationError('Restaurant context missing');
      }
      const order = await service.getOrderById(req.params.id, restaurantId);
      res.status(200).json(order);
    } catch (e) {
      next(e);
    }
  }

  async placeOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId || req.body.restaurantId || (req.query.restaurantId as string);
      const branchId = req.user?.branchId || req.body.branchId || (req.query.branchId as string);
      if (!restaurantId || !branchId) {
        throw new AuthorizationError('Restaurant or Branch context missing');
      }
      const order = await service.placeOrder(restaurantId, branchId, req.body);
      res.status(201).json(order);
    } catch (e) {
      next(e);
    }
  }

  async updateKOTItemStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('Restaurant context missing');
      }
      const { status } = req.body;
      const result = await service.updateKOTItemStatus(req.params.itemId, status, restaurantId);
      res.status(200).json(result);
    } catch (e) {
      next(e);
    }
  }
}
