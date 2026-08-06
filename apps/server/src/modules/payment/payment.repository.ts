import { prisma } from '../../config/database';
import { PaymentStatus, Prisma } from '@prisma/client';

export const paymentRepository = {
  async findBySessionId(sessionId: string) {
    return await prisma.paymentTransaction.findMany({
      where: { sessionId },
    });
  },

  async createTransaction(tx: Prisma.TransactionClient, data: any) {
    return await tx.paymentTransaction.create({
      data,
    });
  },

  async updateSessionPayment(tx: Prisma.TransactionClient, sessionId: string, status: PaymentStatus) {
    return await tx.tableSession.update({
      where: { id: sessionId },
      data: { paymentStatus: status },
    });
  },
};
