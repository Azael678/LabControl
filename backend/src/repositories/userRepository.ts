import { prisma } from '../lib/prisma';

const safeUserSelect = {
  id: true,
  email: true,
  name: true,
  activo: true,
  roleId: true,
  laboratoryId: true,
  createdAt: true,
  updatedAt: true,
  role: {
    select: {
      id: true,
      codigo: true,
      nombre: true,
    },
  },
  laboratory: {
    select: {
      id: true,
      name: true,
      activo: true,
    },
  },
};

export const userRepository = {
  findAll: () =>
    prisma.user.findMany({
      select: safeUserSelect,
      orderBy: { email: 'asc' },
    }),

  findById: (id: number) =>
    prisma.user.findUnique({
      where: { id },
      select: safeUserSelect,
    }),

  findByEmail: (email: string) =>
    prisma.user.findUnique({
      where: { email },
      select: safeUserSelect,
    }),

  findRoleById: (roleId: number) =>
    prisma.role.findUnique({
      where: { id: roleId },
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
    laboratoryId?: number | null;
    activo?: boolean;
  }) =>
    prisma.user.create({
      data,
      select: safeUserSelect,
    }),

  update: (
    id: number,
    data: {
      email?: string;
      name?: string;
      roleId?: number;
      laboratoryId?: number | null;
      activo?: boolean;
    }
  ) =>
    prisma.user.update({
      where: { id },
      data,
      select: safeUserSelect,
    }),

  setActive: (id: number, activo: boolean) =>
    prisma.user.update({
      where: { id },
      data: { activo },
      select: safeUserSelect,
    }),

  updatePassword: (id: number, hashedPassword: string) =>
    prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
      select: { id: true },
    }),
};
