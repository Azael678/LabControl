// Página de acceso denegado - se muestra cuando un usuario intenta acceder a una ruta sin permisos

import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, Home, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const AccessDeniedPage: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
        <div className="mx-auto mb-6 w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
          <Lock className="text-red-600" size={32} />
        </div>

        <h1 className="text-2xl font-bold text-gray-800 mb-2">Acceso denegado</h1>
        <p className="text-gray-600 mb-6">
          No tienes permisos para acceder a esta sección. Tu rol actual es:
        </p>

        {user && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-sm text-gray-500">Usuario:</p>
            <p className="font-medium text-gray-900">{user.name}</p>
            <p className="text-sm text-gray-500 mt-1">Rol: <span className="font-medium text-gray-900 capitalize">{user.role}</span></p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          >
            <Home size={18} /> Ir a mi dashboard
          </Link>
          <button
            onClick={logout}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
          >
            <LogOut size={18} /> Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
};

export default AccessDeniedPage;
