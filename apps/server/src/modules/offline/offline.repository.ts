import { prisma } from '../../config/database';

export const offlineRepository = {
  async orderExists(id: string) {
    const order = await prisma.order.findUnique({
      where: { id },
    });
    return !!order;
  },

  async paymentExists(id: string) {
    const pay = await prisma.paymentTransaction.findUnique({
      where: { id },
    });
    return !!pay;
  },
};
