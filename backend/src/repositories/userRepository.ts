import { prisma } from '../lib/prisma';

export const userRepository = {
  findAll: () =>
    prisma.user.findMany({
      include: { role: true, laboratory: true },
      orderBy: { email: 'asc' },
    }),

  findById: (id: number) =>
    prisma.user.findUnique({
      where: { id },
      include: { role: true, laboratory: true },
    }),

  findByEmail: (email: string) =>
    prisma.user.findUnique({
      where: { email },
      include: { role: true, laboratory: true },
    }),

  findTeachers: () =>
    prisma.user.findMany({
      where: { role: { codigo: 'ACT-03' }, activo: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),

  create: (data: {
    email: string;
    password: string;
    name: string;
    roleId: number;
    laboratoryId?: number;
    activo?: boolean;
  }) =>
    prisma.user.create({ data }),

  update: (id: number, data: {
    email?: string;
    name?: string;
    roleId?: number;
    laboratoryId?: number;
    activo?: boolean;
  }) =>
    prisma.user.update({ where: { id }, data }),

  setActive: (id: number, activo: boolean) =>
    prisma.user.update({ where: { id }, data: { activo } }),
};