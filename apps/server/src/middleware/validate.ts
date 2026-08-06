import { Request, Response, NextFunction } from 'express';
import { Schema } from 'zod';
import { ValidationError } from '../errors/custom-errors';

export const validateRequest = (schema: Schema) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.errors.map(err => `${err.path.join('.')}: ${err.message}`).join(', ');
      return next(new ValidationError(errors));
    }
    req.body = parsed.data;
    next();
  };
};
