import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware';
import { AuthorizationError } from '../errors/custom-errors';

export const authorizeRoles = (...allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AuthorizationError('User context not found');
    }

    const userRole = req.user.role.toUpperCase();
    const mappedAllowed = allowedRoles.map(r => r.toUpperCase());

    if (!mappedAllowed.includes(userRole)) {
      throw new AuthorizationError('You do not have permission to access this resource');
    }

    next();
  };
};
