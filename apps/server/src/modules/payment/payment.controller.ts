import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { PaymentService } from './payment.service';
import { AuthorizationError } from '../../errors/custom-errors';

const service = new PaymentService();

export class PaymentController {
  async getPayments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const sessionId = req.params.sessionId;
      const payments = await service.getPaymentsBySession(sessionId);
      res.status(200).json(payments);
    } catch (e) {
      next(e);
    }
  }

  async processPayment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId || req.body.restaurantId;
      const branchId = req.user?.branchId || req.body.branchId;
      if (!restaurantId || !branchId) {
        throw new AuthorizationError('Restaurant or Branch context missing');
      }
      const payment = await service.processPayment(restaurantId, branchId, req.body);
      res.status(201).json(payment);
    } catch (e) {
      next(e);
    }
  }

  async receiveWebhook(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await service.processWebhook(req.body);
      res.status(200).json(result);
    } catch (e) {
      next(e);
    }
  }
}
