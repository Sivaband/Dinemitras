import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { OfflineService } from './offline.service';
import { AuthorizationError, ValidationError } from '../../errors/custom-errors';

const service = new OfflineService();

export class OfflineController {
  async syncOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      const branchId = req.user?.branchId;
      if (!restaurantId || !branchId) {
        throw new AuthorizationError('Restaurant or Branch context missing from token');
      }

      const { orders } = req.body;
      if (!orders || !Array.isArray(orders)) {
        throw new ValidationError('Invalid orders payload format');
      }

      const result = await service.syncOrders(restaurantId, branchId, orders);
      res.status(200).json(result);
    } catch (e) {
      next(e);
    }
  }

  async syncPayments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      const branchId = req.user?.branchId;
      if (!restaurantId || !branchId) {
        throw new AuthorizationError('Restaurant or Branch context missing from token');
      }

      const { payments } = req.body;
      if (!payments || !Array.isArray(payments)) {
        throw new ValidationError('Invalid payments payload format');
      }

      const result = await service.syncPayments(restaurantId, branchId, payments);
      res.status(200).json(result);
    } catch (e) {
      next(e);
    }
  }
}
