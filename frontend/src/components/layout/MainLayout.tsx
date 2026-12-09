// Layout principal con barra lateral y encabezado superior
// Muestra nombre del usuario, rol y boton de cerrar sesion
// Adapta enlaces del menu segun permisos de cada rol

import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { UserRole } from '../../types/api';
import { ROLE_LABELS, ROLE_INITIAL_ROUTES } from '../../types/api';
import {
  LayoutDashboard,
  Users,
  Package,
  Building2,
  History,
  AlertTriangle,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User,
  Shield,
  BookOpen,
  Eye,
} from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: UserRole[];
  badge?: string;
}

const navigation: NavItem[] = [
  // Administrador (ACT-01)
  { label: 'Dashboard', href: '/admin/dashboard', icon: <LayoutDashboard size={18} />, roles: ['ACT-01'] },
  { label: 'Usuarios', href: '/admin/users', icon: <Users size={18} />, roles: ['ACT-01'] },
  { label: 'Equipos', href: '/admin/equipments', icon: <Package size={18} />, roles: ['ACT-01'] },
  { label: 'Laboratorios', href: '/admin/laboratories', icon: <Building2 size={18} />, roles: ['ACT-01'] },
  { label: 'Incidencias', href: '/admin/incidents', icon: <AlertTriangle size={18} />, roles: ['ACT-01'] },
  { label: 'Historial de Equipos', href: '/admin/history/equipment/1', icon: <History size={18} />, roles: ['ACT-01'] },
  { label: 'Historial de Estudiantes', href: '/admin/history/student/1', icon: <BookOpen size={18} />, roles: ['ACT-01'] },

  // Encargado de Laboratorio (ACT-02)
  { label: 'Dashboard y Ventanilla', href: '/lab-assistant/dashboard', icon: <LayoutDashboard size={18} />, roles: ['ACT-02'] },
  { label: 'Equipos del Laboratorio', href: '/lab-assistant/equipments', icon: <Package size={18} />, roles: ['ACT-02'] },
  { label: 'Incidencias del Laboratorio', href: '/lab-assistant/incidents', icon: <AlertTriangle size={18} />, roles: ['ACT-02'] },
  { label: 'Historial de Equipos del Lab', href: '/lab-assistant/history', icon: <History size={18} />, roles: ['ACT-02'] },

  // Docente (ACT-03)
  { label: 'Dashboard y Solicitudes', href: '/teacher/dashboard', icon: <LayoutDashboard size={18} />, roles: ['ACT-03'] },
  { label: 'Historial de Autorizaciones', href: '/teacher/history', icon: <History size={18} />, roles: ['ACT-03'] },
  { label: 'Catálogo de Equipos', href: '/teacher/equipments', icon: <Eye size={18} />, roles: ['ACT-03'] },

  // Estudiante (ACT-04)
  { label: 'Dashboard y Préstamos', href: '/student/dashboard', icon: <LayoutDashboard size={18} />, roles: ['ACT-04'] },
  { label: 'Catálogo de Equipos', href: '/student/catalog', icon: <Package size={18} />, roles: ['ACT-04'] },
  { label: 'Mi Historial Completo', href: '/student/history', icon: <History size={18} />, roles: ['ACT-04'] },
  { label: 'Mis Incidencias', href: '/student/incidents', icon: <AlertTriangle size={18} />, roles: ['ACT-04'] },
];

const MainLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  if (!user) return <Outlet />;

  const userNavItems = navigation.filter(item => item.roles.includes(user.role));
  const initialRoute = ROLE_INITIAL_ROUTES[user.role] || '/';

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
  };

  const isActive = (href: string) => {
    const currentPath = window.location.pathname;
    if (href === '/admin/dashboard' || href === '/lab-assistant/dashboard' || href === '/teacher/dashboard' || href === '/student/dashboard') {
      return currentPath === href || currentPath.startsWith(href + '/');
    }
    return currentPath === href;
  };

  return (
    <div className='min-h-screen bg-gray-50 flex'>
      {sidebarOpen && (
        <div className='fixed inset-0 bg-black/20 z-40 lg:hidden' onClick={() => setSidebarOpen(false)} aria-hidden='true' />
      )}
      <aside className={'fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ' + (sidebarOpen ? 'translate-x-0' : '-translate-x-full')} aria-label='Menu principal'>
        <div className='flex flex-col h-full'>
          <div className='p-4 border-b border-gray-200 flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <div className='w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center'><Shield className='text-white' size={18} /></div>
              <span className='text-xl font-bold text-gray-800'>LabControl</span>
            </div>
            <button className='lg:hidden p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100' onClick={() => setSidebarOpen(false)} aria-label='Cerrar menu'><X size={24} /></button>
          </div>
          <nav className='flex-1 p-4 space-y-1 overflow-y-auto' aria-label='Navegacion principal'>
            {userNavItems.map((item) => (
              <NavLink key={item.href} to={item.href} className={({ isActive: active }) => 'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ' + (active ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900')} onClick={() => setSidebarOpen(false)}>
                <span className='flex-shrink-0' aria-hidden='true'>{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className='p-4 border-t border-gray-200'><p className='text-xs text-gray-400 text-center'>LabControl v1.0</p></div>
        </div>
      </aside>
      <div className='flex-1 flex flex-col lg:ml-0 min-w-0'>
        <header className='sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm'>
          <div className='flex items-center justify-between h-16 px-4 sm:px-6'>
            <div className='flex items-center gap-4'>
              <button className='lg:hidden p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100' onClick={() => setSidebarOpen(true)} aria-label='Abrir menu' aria-expanded={sidebarOpen}><Menu size={24} /></button>
              <h1 className='text-lg font-semibold text-gray-800 hidden sm:block'>{userNavItems.find(item => isActive(item.href))?.label || 'Dashboard'}</h1>
            </div>
            <div className='relative'>
              <button onClick={() => setUserMenuOpen(!userMenuOpen)} className='flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2' aria-expanded={userMenuOpen} aria-haspopup='true'>
                <div className='w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center'><User className='text-blue-600' size={18} /></div>
                <div className='hidden md:block text-left'>
                  <p className='text-sm font-medium text-gray-900'>{user.name}</p>
                  <p className='text-xs text-gray-500 capitalize'>{ROLE_LABELS[user.role]}</p>
                </div>
                <ChevronDown className='text-gray-400 hidden md:block' size={16} />
              </button>
              {userMenuOpen && (
                <>
                  <div className='fixed inset-0 z-40' onClick={() => setUserMenuOpen(false)} aria-hidden='true' />
                  <div className='absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50'>
                    <div className='px-4 py-3 border-b border-gray-100'>
                      <p className='text-sm font-medium text-gray-900'>{user.name}</p>
                      <p className='text-xs text-gray-500 capitalize'>{ROLE_LABELS[user.role]}</p>
                      <p className='text-xs text-gray-400 truncate'>{user.email}</p>
                    </div>
                    <NavLink to={initialRoute} className='flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50' onClick={() => setUserMenuOpen(false)}>
                      <LayoutDashboard size={16} /> Mi dashboard
                    </NavLink>
                    <button onClick={handleLogout} className='flex items-center gap-3 w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-50'>
                      <LogOut size={16} /> Cerrar sesion
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        <main className='flex-1 p-4 sm:p-6 lg:p-8'><Outlet /></main>
      </div>
    </div>
  );
};

export default MainLayout;
