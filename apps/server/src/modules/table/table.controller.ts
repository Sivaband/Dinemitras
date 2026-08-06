import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { TableService } from './table.service';
import { AuthorizationError } from '../../errors/custom-errors';

const service = new TableService();

export class TableController {
  async getTables(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      const branchId = req.user?.branchId || (req.query.branchId as string);
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context');
      }
      const tables = await service.getTables(restaurantId, branchId);
      res.status(200).json(tables);
    } catch (e) {
      next(e);
    }
  }

  async createTable(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      const branchId = req.user?.branchId || req.body.branchId;
      if (!restaurantId || !branchId) {
        throw new AuthorizationError('Restaurant or Branch context missing');
      }
      const table = await service.createTable(restaurantId, branchId, req.body);
      res.status(201).json(table);
    } catch (e) {
      next(e);
    }
  }

  async updateTable(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context');
      }
      const table = await service.updateTable(req.params.id, restaurantId, req.body);
      res.status(200).json(table);
    } catch (e) {
      next(e);
    }
  }

  async getActiveSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context');
      }
      const session = await service.getActiveSession(req.params.id, restaurantId);
      res.status(200).json(session);
    } catch (e) {
      next(e);
    }
  }

  async startSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context');
      }
      const session = await service.startSession(req.params.id, restaurantId, req.body);
      res.status(201).json(session);
    } catch (e) {
      next(e);
    }
  }

  async endSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context');
      }
      const ended = await service.endSession(req.params.id, restaurantId);
      res.status(200).json(ended);
    } catch (e) {
      next(e);
    }
  }
}
