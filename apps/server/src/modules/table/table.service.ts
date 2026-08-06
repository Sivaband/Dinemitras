import { tableRepository } from './table.repository';
import { NotFoundError, ConflictError } from '../../errors/custom-errors';
import { TableStatus } from '@prisma/client';
import crypto from 'crypto';

export class TableService {
  async getTables(restaurantId: string, branchId?: string) {
    return await tableRepository.findMany(restaurantId, branchId);
  }

  async getTableById(id: string, restaurantId: string) {
    const table = await tableRepository.findById(id);
    if (!table || table.restaurantId !== restaurantId) {
      throw new NotFoundError('Table not found');
    }
    return table;
  }

  async createTable(restaurantId: string, branchId: string, data: any) {
    const id = data.id || crypto.randomUUID();
    return await tableRepository.create({
      ...data,
      id,
      restaurantId,
      branchId,
    });
  }

  async updateTable(id: string, restaurantId: string, data: any) {
    await this.getTableById(id, restaurantId);
    return await tableRepository.update(id, data);
  }

  async getActiveSession(tableId: string, restaurantId: string) {
    await this.getTableById(tableId, restaurantId);
    return await tableRepository.findActiveSession(tableId);
  }

  async startSession(tableId: string, restaurantId: string, data: any) {
    const table = await this.getTableById(tableId, restaurantId);
    
    const active = await tableRepository.findActiveSession(tableId);
    if (active) {
      return active;
    }

    const sessionId = data.id || crypto.randomUUID();
    const sessionToken = data.sessionToken || crypto.randomUUID();

    const session = await tableRepository.createSession({
      id: sessionId,
      sessionToken,
      restaurantId,
      branchId: table.branchId,
      tableId,
      customerName: data.customerName || 'Guest',
      customerPhone: data.customerPhone || null,
      status: 'Active',
    });

    await tableRepository.update(tableId, { status: TableStatus.OCCUPIED });

    return session;
  }

  async endSession(tableId: string, restaurantId: string) {
    await this.getTableById(tableId, restaurantId);
    const session = await tableRepository.findActiveSession(tableId);
    if (!session) {
      throw new NotFoundError('No active session found for this table');
    }

    const ended = await tableRepository.updateSession(session.id, {
      status: 'Completed',
      endedAt: new Date(),
    });

    await tableRepository.update(tableId, { status: TableStatus.AVAILABLE });

    return ended;
  }
}
