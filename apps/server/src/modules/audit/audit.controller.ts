import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { AuditService } from './audit.service';
import { AuthorizationError } from '../../errors/custom-errors';

const service = new AuditService();

export class AuditController {
  async getLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('Restaurant context missing');
      }
      const logs = await service.getLogs(restaurantId);
      res.status(200).json(logs);
    } catch (e) {
      next(e);
    }
  }
}
