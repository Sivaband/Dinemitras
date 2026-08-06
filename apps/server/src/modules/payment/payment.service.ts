import { paymentRepository } from './payment.repository';
import { prisma } from '../../config/database';
import { socketBroadcaster } from '../../server';
import { NotFoundError } from '../../errors/custom-errors';
import crypto from 'crypto';
import { PaymentStatus, TableStatus } from '@prisma/client';

export class PaymentService {
  async getPaymentsBySession(sessionId: string) {
    return await paymentRepository.findBySessionId(sessionId);
  }

  async processPayment(restaurantId: string, branchId: string, data: any) {
    const { sessionId, orderId, amount, method, gateway, transactionId } = data;

    const session = await prisma.tableSession.findUnique({
      where: { id: sessionId },
      include: {
        orders: {
          where: { isDeleted: false },
        },
      },
    });

    if (!session) {
      throw new NotFoundError('Table session not found');
    }

    const totalOrdered = session.orders.reduce((sum, order) => sum + Number(order.grandTotal), 0);
    const existingPayments = await prisma.paymentTransaction.findMany({
      where: { sessionId },
    });
    const totalPaidBefore = existingPayments.reduce((sum, tx) => sum + Number(tx.amount), 0);
    const newTotalPaid = totalPaidBefore + Number(amount);

    return await prisma.$transaction(async (tx) => {
      const billNumber = `BILL-${Date.now().toString().substring(6)}`;

      const transaction = await paymentRepository.createTransaction(tx, {
        id: crypto.randomUUID(),
        sessionId,
        orderId: orderId || null,
        restaurantId,
        branchId,
        billNumber,
        amount: Number(amount),
        method,
        gateway: gateway || null,
        transactionId: transactionId || null,
        status: PaymentStatus.PAID,
      });

      let paymentStatus: PaymentStatus = PaymentStatus.PARTIAL;
      if (newTotalPaid >= totalOrdered) {
        paymentStatus = PaymentStatus.PAID;
      }

      await paymentRepository.updateSessionPayment(tx, sessionId, paymentStatus);

      if (paymentStatus === PaymentStatus.PAID) {
        await tx.tableSession.update({
          where: { id: sessionId },
          data: {
            status: 'Completed',
            endedAt: new Date(),
          },
        });

        await tx.restaurantTable.update({
          where: { id: session.tableId },
          data: { status: TableStatus.AVAILABLE },
        });

        socketBroadcaster.emitToRoom(session.tableId, 'session-ended', { sessionId });
      }

      socketBroadcaster.emitToRoom(branchId, 'payment-received', { sessionId, amount, paymentStatus });

      return transaction;
    });
  }

  async processWebhook(payload: any) {
    console.log('Payment Gateway Webhook received:', payload);
    return { received: true, verified: true };
  }
}
