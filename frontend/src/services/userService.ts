// Servicio de Usuarios — /api/users
import api from './api';
import type { User, UserRole } from '../types/api';

type UserResponse = Omit<User, 'role'> & {
  role: { codigo: UserRole };
};

const normalizeUser = (user: UserResponse): User => ({
  ...user,
  role: user.role.codigo,
});

export const userService = {
  // GET /api/users/teachers (ACT-01, ACT-04)
  getTeachers: async (): Promise<Array<{ id: number; name: string }>> => {
    const response = await api.get('/users/teachers');
    return response.data;
  },

  // GET /api/users (ACT-01)
  list: async (): Promise<User[]> => {
    const response = await api.get<UserResponse[]>('/users');
    return response.data.map(normalizeUser);
  },

  // GET /api/users/:id (ACT-01)
  getById: async (id: number): Promise<User> => {
    const response = await api.get<UserResponse>(`/users/${id}`);
    return normalizeUser(response.data);
  },

  // POST /api/users (ACT-01)
  create: async (data: {
    email: string;
    password: string;
    name: string;
    roleId: number;
    laboratoryId: number | null;
    activo?: boolean;
  }): Promise<User> => {
    const response = await api.post<UserResponse>('/users', data);
    return normalizeUser(response.data);
  },

  // PATCH /api/users/:id (ACT-01)
  update: async (id: number, data: Partial<{
    email: string;
    name: string;
    roleId: number;
    laboratoryId: number | null;
    activo: boolean;
  }>): Promise<User> => {
    const response = await api.patch<UserResponse>(`/users/${id}`, data);
    return normalizeUser(response.data);
  },

  // PATCH /api/users/:id/status (ACT-01)
  setActive: async (id: number, activo: boolean): Promise<User> => {
    const response = await api.patch<UserResponse>(`/users/${id}/status`, { activo });
    return normalizeUser(response.data);
  },

  // POST /api/users/:id/reset-password (ACT-01)
  resetPassword: async (id: number): Promise<{ temporaryPassword: string }> => {
    const response = await api.post(`/users/${id}/reset-password`);
    return response.data;
  },
};