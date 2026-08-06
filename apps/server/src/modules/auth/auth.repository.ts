import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';

export const authRepository = {
  async findByEmail(tx: Prisma.TransactionClient = prisma, email: string) {
    return await tx.profile.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
  },

  async createProfile(tx: Prisma.TransactionClient = prisma, data: any) {
    return await tx.profile.create({
      data: {
        id: data.id,
        email: data.email.toLowerCase().trim(),
        fullName: data.fullName,
        phone: data.phone,
        role: data.role,
        restaurantId: data.restaurantId || null,
        branchId: data.branchId || null,
        status: data.status || 'active',
        passwordHash: data.passwordHash,
      },
    });
  },
};
