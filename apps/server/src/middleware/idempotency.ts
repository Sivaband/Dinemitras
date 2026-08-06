import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../config/redis';

export const enforceIdempotency = async (req: Request, res: Response, next: NextFunction) => {
  const key = req.headers['idempotency-key'];
  if (!key) return next();

  const redisKey = `idempotency:${key}`;
  
  try {
    const cachedResponse = await redisClient.get(redisKey);
    if (cachedResponse) {
      const { status, body } = JSON.parse(cachedResponse);
      return res.status(status).json(body);
    }

    const originalJson = res.json;
    res.json = function (body: any) {
      redisClient.setEx(redisKey, 86400, JSON.stringify({ status: res.statusCode, body })).catch((e: any) => {
        console.error('Failed to set idempotency cache in Redis', e);
      });
      return originalJson.call(this, body);
    };
  } catch (error) {
    console.error('Idempotency middleware error', error);
  }

  next();
};
