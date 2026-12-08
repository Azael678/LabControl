import { prisma } from '../lib/prisma';

export const authRepository = {
  findByEmail: (email: string) =>
    prisma.user.findUnique({
      where: { email },
      include: { role: true },
    }),

  findById: (userId: number) =>
    prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    }),
};