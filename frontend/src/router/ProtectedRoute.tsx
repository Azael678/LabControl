// Componentes de ruta protegida y layout autenticado

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/api';
import { ROLE_INITIAL_ROUTES } from '../types/api';
import MainLayout from '../components/layout/MainLayout';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children?: React.ReactNode;
}

// Componente para rutas protegidas que requieren autenticación y roles específicos
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles, children }) => {
  const { isAuthenticated, isLoading, user, hasRole } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-3 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Si se especifican roles permitidos, validar
  if (allowedRoles && allowedRoles.length > 0) {
    if (!user || !hasRole(allowedRoles)) {
      return <Navigate to="/access-denied" replace />;
    }
  }

  return children ? <>{children}</> : <Outlet />;
};

// Componente para redirigir al dashboard correspondiente según rol
export const RoleRedirect: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-3 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  const initialRoute = ROLE_INITIAL_ROUTES[user.role] || '/login';
  return <Navigate to={initialRoute} replace />;
};

// Layout principal con sidebar y header (para rutas autenticadas)
export const AuthenticatedLayout: React.FC = () => {
  return <MainLayout />;
};