import { auditRepository } from './audit.repository';
import crypto from 'crypto';

export class AuditService {
  async getLogs(restaurantId: string) {
    return await auditRepository.findMany(restaurantId);
  }

  async logAction(restaurantId: string, userId: string, action: string, details: any = {}) {
    return await auditRepository.log({
      id: crypto.randomUUID(),
      restaurantId,
      userId,
      action,
      details: details ? details : undefined,
    });
  }
}
