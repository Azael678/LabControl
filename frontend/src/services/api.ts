// Cliente HTTP centralizado con Axios
// Lee la dirección del servidor desde variable de entorno Vite con respaldo en http://localhost:3000/api
// Adjunta automáticamente Authorization: Bearer <token> cuando existe sesión
// Normaliza mensajes de error del backend
// Limpia sesión y redirige a /login ante error 401

import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import type { ApiError, LoginResponse, MeResponse } from '../types/api';

// Configuración de la URL base
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Claves de localStorage
const TOKEN_KEY = 'labcontrol_token';
const USER_KEY = 'labcontrol_user';

// Instancia de Axios
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Función para obtener el token del localStorage
const getToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

// Función para limpiar la sesión
const clearSession = (): void => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // Ignorar errores de localStorage
  }
};

// Función para redirigir al login
const redirectToLogin = (): void => {
  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

// Interceptor de request: adjunta Authorization header
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor de response: maneja 401 y normaliza errores
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    // Error 401: token inválido, expirado o cuenta inactiva
    if (error.response?.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      const isOnLoginPage = window.location.pathname === '/login';
      // No limpiar sesión ni redirigir si falla el login o ya estamos en /login
      if (!isLoginRequest && !isOnLoginPage) {
        clearSession();
        redirectToLogin();
        return Promise.reject(createNormalizedError('Sesión expirada o inválida. Por favor, inicie sesión nuevamente.', 'UNAUTHORIZED'));
      }
      if (error.response?.data) {
        const loginError = error.response.data;
        return Promise.reject(createNormalizedError(loginError.error || 'No se pudo iniciar sesión.', loginError.code || 'UNAUTHORIZED', loginError.details));
      }
    }

    // Normalizar otros errores
    if (error.response?.data) {
      const backendError = error.response.data;
      return Promise.reject(createNormalizedError(backendError.error || 'Error del servidor', backendError.code || 'SERVER_ERROR', backendError.details));
    }

    // Error de red o timeout
    if (error.code === 'ECONNABORTED' || error.message === 'Network Error') {
      return Promise.reject(createNormalizedError('No se pudo conectar con el servidor. Verifique su conexión.', 'NETWORK_ERROR'));
    }

    // Error genérico
    return Promise.reject(createNormalizedError(error.message || 'Error desconocido', 'UNKNOWN_ERROR'));
  }
);

// Crea un error normalizado
function createNormalizedError(message: string, code: string, details?: ApiError['details']): Error & { code: string; details?: ApiError['details'] } {
  const err = new Error(message) as Error & { code: string; details?: ApiError['details'] };
  err.code = code;
  err.details = details;
  return err;
}

// Funciones de utilidad para auth
export const authApi = {
  // POST /api/auth/login
  login: async (credentials: { email: string; password: string }): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', credentials);
    return response.data;
  },

  // GET /api/auth/me
  me: async (): Promise<MeResponse> => {
    const response = await api.get<MeResponse>('/auth/me');
    return response.data;
  },
};

// Funciones de utilidad para gestión de sesión
export const session = {
  setToken: (token: string): void => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // Ignorar errores
    }
  },

  getToken,

  removeToken: (): void => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignorar errores
    }
  },

  setUser: (user: MeResponse): void => {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // Ignorar errores
    }
  },

  getUser: (): MeResponse | null => {
    try {
      const userStr = localStorage.getItem(USER_KEY);
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  },

  removeUser: (): void => {
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      // Ignorar errores
    }
  },

  clear: clearSession,
};

export default api;