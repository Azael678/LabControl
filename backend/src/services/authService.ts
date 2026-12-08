import { authRepository } from '../repositories/authRepository';
import * as bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '8h';

export interface LoginResult {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: string;
    laboratoryId: number | null;
  };
}

export const login = async (email: string, password: string): Promise<LoginResult> => {
  const user = await authRepository.findByEmail(email);

  if (!user) {
    throw new Error('Credenciales inválidas');
  }

  if (!user.activo) {
    throw new Error('Cuenta inactiva o suspendida');
  }

  const passwordMatches = await bcrypt.compare(password, user.password);

  if (!passwordMatches) {
    throw new Error('Credenciales inválidas');
  }

  if (!JWT_SECRET) {
    throw new Error('Configuración de servidor inválida');
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role.codigo },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role.codigo,
      laboratoryId: user.laboratoryId ?? null,
    },
  };
};

export const getMe = async (userId: number) => {
  const user = await authRepository.findById(userId);

  if (!user) {
    throw new Error('Usuario no encontrado');
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role.codigo,
    laboratoryId: user.laboratoryId ?? null,
    activo: user.activo,
  };
};

export const authService = {
  login,
  getMe,
};