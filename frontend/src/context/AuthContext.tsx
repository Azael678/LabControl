// Contexto global de autenticación
// Gestiona login (POST /api/auth/login), logout y verificación automática al recargar (GET /api/auth/me)

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { authApi, session } from '../services/api';
import type { MeResponse, UserRole, LoginResponse } from '../types/api';

export interface AuthContextType {
  user: MeResponse | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  hasRole: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<MeResponse | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Verifica si el usuario tiene uno de los roles permitidos
  const hasRole = useCallback((roles: UserRole[]): boolean => {
    if (!user) return false;
    return roles.includes(user.role);
  }, [user]);

  // Carga la sesión desde localStorage al montar
  const initializeAuth = useCallback(async () => {
    const storedToken = session.getToken();
    const storedUser = session.getUser();

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(storedUser);

      // Verificar con el servidor que la sesión sigue válida
      try {
        const freshUser = await authApi.me();
        setUser(freshUser);
        session.setUser(freshUser);
      } catch {
        // Si falla, limpiar sesión
        session.clear();
        setToken(null);
        setUser(null);
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Login: POST /api/auth/login
  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const response: LoginResponse = await authApi.login({ email, password });

      // Guardar token y usuario
      session.setToken(response.token);
      session.setUser({
        id: response.user.id,
        email: response.user.email,
        name: response.user.name,
        role: response.user.role,
        laboratoryId: response.user.laboratoryId,
        activo: true, // El login ya valida que la cuenta esté activa
      });

      setToken(response.token);
      setUser({
        id: response.user.id,
        email: response.user.email,
        name: response.user.name,
        role: response.user.role,
        laboratoryId: response.user.laboratoryId,
        activo: true,
      });

      return { success: true };
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };

      // Manejar errores específicos del backend
      if (err.message?.includes('inactiva') || err.message?.includes('suspendida')) {
        return { success: false, error: 'La cuenta está suspendida. Contacte al administrador.' };
      }
      if (err.code === 'UNAUTHORIZED' || err.message?.includes('credenciales') || err.message?.includes('inválidas')) {
        return { success: false, error: 'Correo o contraseña incorrectos' };
      }
      if (err.code === 'NETWORK_ERROR') {
        return { success: false, error: 'No se pudo conectar con el servidor. Verifique su conexión.' };
      }

      return { success: false, error: err.message || 'Error al iniciar sesión' };
    } finally {
      setIsLoading(false);
    }
  };

  // Logout: limpia sesión local y redirige
  const logout = useCallback(() => {
    session.clear();
    setToken(null);
    setUser(null);
    window.location.href = '/login';
  }, []);

  // Refrescar usuario desde el servidor (útil después de cambios de perfil)
  const refreshUser = useCallback(async (): Promise<void> => {
    const currentToken = session.getToken();
    if (!currentToken) return;

    try {
      const freshUser = await authApi.me();
      setUser(freshUser);
      session.setUser(freshUser);
    } catch {
      // Si falla, la sesión se limpiará por el interceptor 401
      logout();
    }
  }, [logout]);

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated: !!user && !!token,
    login,
    logout,
    refreshUser,
    hasRole,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook tipado para usar el contexto de autenticación
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};
