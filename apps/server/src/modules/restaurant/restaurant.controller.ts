import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { RestaurantService } from './restaurant.service';
import { AuthorizationError } from '../../errors/custom-errors';

const service = new RestaurantService();

export class RestaurantController {
  async getMyRestaurant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant associated with user profile');
      }
      const restaurant = await service.getRestaurant(restaurantId);
      res.status(200).json(restaurant);
    } catch (e) {
      next(e);
    }
  }

  async updateMyRestaurant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant associated with user profile');
      }
      const updated = await service.updateRestaurant(restaurantId, req.body);
      res.status(200).json(updated);
    } catch (e) {
      next(e);
    }
  }

  async getMyBranches(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant associated with user profile');
      }
      const branches = await service.getBranches(restaurantId);
      res.status(200).json(branches);
    } catch (e) {
      next(e);
    }
  }

  async createBranch(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant associated with user profile');
      }
      const branch = await service.createBranch(restaurantId, req.body);
      res.status(201).json(branch);
    } catch (e) {
      next(e);
    }
  }

  async updateBranch(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      const branchId = req.params.id;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant associated with user profile');
      }
      const branch = await service.updateBranch(branchId, restaurantId, req.body);
      res.status(200).json(branch);
    } catch (e) {
      next(e);
    }
  }
}
