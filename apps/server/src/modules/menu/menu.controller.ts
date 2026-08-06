import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.middleware';
import { MenuService } from './menu.service';
import { AuthorizationError } from '../../errors/custom-errors';

const service = new MenuService();

export class MenuController {
  async getCategories(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId || (req.query.restaurantId as string);
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      const categories = await service.getCategories(restaurantId);
      res.status(200).json(categories);
    } catch (e) {
      next(e);
    }
  }

  async createCategory(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      const category = await service.createCategory(restaurantId, req.body);
      res.status(201).json(category);
    } catch (e) {
      next(e);
    }
  }

  async getItems(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId || (req.query.restaurantId as string);
      const categoryId = req.query.categoryId as string;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      const items = await service.getItems(restaurantId, categoryId);
      res.status(200).json(items);
    } catch (e) {
      next(e);
    }
  }

  async getItemById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId || (req.query.restaurantId as string);
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      const item = await service.getItemById(req.params.id, restaurantId);
      res.status(200).json(item);
    } catch (e) {
      next(e);
    }
  }

  async createItem(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      const item = await service.createItem(restaurantId, req.body);
      res.status(201).json(item);
    } catch (e) {
      next(e);
    }
  }

  async updateItem(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      const item = await service.updateItem(req.params.id, restaurantId, req.body);
      res.status(200).json(item);
    } catch (e) {
      next(e);
    }
  }

  async deleteItem(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      await service.deleteItem(req.params.id, restaurantId);
      res.status(200).json({ success: true });
    } catch (e) {
      next(e);
    }
  }

  async createAddon(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId;
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      const addon = await service.createAddon(restaurantId, req.body);
      res.status(201).json(addon);
    } catch (e) {
      next(e);
    }
  }

  async getAddons(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const restaurantId = req.user?.restaurantId || (req.query.restaurantId as string);
      if (!restaurantId) {
        throw new AuthorizationError('No restaurant context found');
      }
      const addons = await service.getAddons(restaurantId);
      res.status(200).json(addons);
    } catch (e) {
      next(e);
    }
  }
}
