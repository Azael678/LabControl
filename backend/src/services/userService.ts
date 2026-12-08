import { userRepository } from '../repositories/userRepository';
import * as bcrypt from 'bcryptjs';
import { AppError } from '../utils/AppError';

const TEMP_PASSWORD_LENGTH = 10;

const generateTempPassword = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < TEMP_PASSWORD_LENGTH; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const userService = {
  getAll: () => userRepository.findAll(),

  getTeachers: () => userRepository.findTeachers(),

  create: async (data: {
    email: string;
    password: string;
    name: string;
    roleId: number;
    laboratoryId?: number;
    activo?: boolean;
  }) => {
    const existing = await userRepository.findByEmail(data.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_DUPLICATE', 'Email ya registrado');
    }
    const hashedPassword = await bcrypt.hash(data.password, 10);
    return userRepository.create({
      ...data,
      password: hashedPassword,
    });
  },

  update: async (id: number, data: {
    email?: string;
    name?: string;
    roleId?: number;
    laboratoryId?: number;
    activo?: boolean;
  }) => {
    const existing = await userRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
    }
    if (data.email && data.email !== existing.email) {
      const emailTaken = await userRepository.findByEmail(data.email);
      if (emailTaken) {
        throw new AppError(409, 'EMAIL_DUPLICATE', 'Email ya registrado');
      }
    }
    return userRepository.update(id, data);
  },

  setActive: async (id: number, activo: boolean) => {
    const existing = await userRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
    }
    return userRepository.setActive(id, activo);
  },

  resetPassword: async (id: number) => {
    const existing = await userRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Usuario no encontrado');
    }
    const tempPassword = generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    await userRepository.update(id, { password: hashedPassword });
    return { temporaryPassword: tempPassword };
  },
};