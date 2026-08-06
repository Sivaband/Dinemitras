import { prisma } from '../../config/database';

export const auditRepository = {
  async findMany(restaurantId: string) {
    return await prisma.auditLog.findMany({
      where: { restaurantId },
      include: {
        profile: {
          select: { fullName: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async log(data: any) {
    return await prisma.auditLog.create({
      data,
    });
  },
};
