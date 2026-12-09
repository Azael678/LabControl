import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoginPage from '../pages/LoginPage';
import AccessDeniedPage from '../pages/AccessDeniedPage';
import { ProtectedRoute, RoleRedirect, AuthenticatedLayout } from './ProtectedRoute';
import StudentDashboard from '@/features/student/pages/StudentDashboard';
import StudentCatalog from '@/features/student/pages/StudentCatalog';
import TeacherDashboard from '@/features/teacher/pages/TeacherDashboard';
import TeacherHistory from '@/features/teacher/pages/TeacherHistory';
import TeacherEquipments from '@/features/teacher/pages/TeacherEquipments';
import LabAssistantDashboard from '@/features/lab-assistant/pages/LabAssistantDashboard';
import LabEquipments from '@/features/lab-assistant/pages/LabEquipments';
import LabHistory from '@/features/lab-assistant/pages/LabHistory';
import AdminDashboard from '@/features/admin/pages/AdminDashboard';
import AdminLaboratories from '@/features/admin/pages/AdminLaboratories';
import AdminEquipments from '@/features/admin/pages/AdminEquipments';
import AdminUsers from '@/features/admin/pages/AdminUsers';
import { IncidentList } from '@/features/shared/IncidentList';
import { HistoryView } from '@/features/shared/HistoryView';

const StudentIncidents: React.FC = () => { const { user } = useAuth(); return <IncidentList ownOnly={user?.id} />; };
const StudentHistory: React.FC = () => { const { user } = useAuth(); return user ? <HistoryView kind="student" fixedId={user.id} /> : null; };

const RoleArea: React.FC<{ roles: Array<'ACT-01'|'ACT-02'|'ACT-03'|'ACT-04'> }> = ({ roles }) => <ProtectedRoute allowedRoles={roles}><Outlet /></ProtectedRoute>;

const PrivateRoutes: React.FC = () => <Routes><Route element={<AuthenticatedLayout />}>
  <Route path="/" element={<RoleRedirect />} />
  <Route path="/admin/*" element={<RoleArea roles={['ACT-01']} />}>
    <Route index element={<AdminDashboard />} /><Route path="dashboard" element={<AdminDashboard />} />
    <Route path="laboratories" element={<AdminLaboratories />} /><Route path="equipments" element={<AdminEquipments />} />
    <Route path="users" element={<AdminUsers />} /><Route path="incidents" element={<IncidentList admin />} />
    <Route path="history/equipment/:id" element={<HistoryView kind="equipment" />} /><Route path="history/student/:id" element={<HistoryView kind="student" />} />
  </Route>
  <Route path="/lab-assistant/*" element={<RoleArea roles={['ACT-02']} />}>
    <Route index element={<LabAssistantDashboard />} /><Route path="dashboard" element={<LabAssistantDashboard />} />
    <Route path="equipments" element={<LabEquipments />} /><Route path="incidents" element={<IncidentList />} /><Route path="history" element={<LabHistory />} />
    <Route path="history/equipment/:id" element={<HistoryView kind="equipment" />} />
  </Route>
  <Route path="/teacher/*" element={<RoleArea roles={['ACT-03']} />}>
    <Route index element={<TeacherDashboard />} /><Route path="dashboard" element={<TeacherDashboard />} />
    <Route path="history" element={<TeacherHistory />} /><Route path="equipments" element={<TeacherEquipments />} />
  </Route>
  <Route path="/student/*" element={<RoleArea roles={['ACT-04']} />}>
    <Route index element={<StudentDashboard />} /><Route path="dashboard" element={<StudentDashboard />} />
    <Route path="catalog" element={<StudentCatalog />} /><Route path="history" element={<StudentHistory />} /><Route path="incidents" element={<StudentIncidents />} />
  </Route>
  <Route path="*" element={<Navigate to="/" replace />} />
</Route></Routes>;

const AppRoutes: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-gray-50"><div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" /></div>;
  return <BrowserRouter><Routes><Route path="/login" element={<LoginPage />} /><Route path="/access-denied" element={<AccessDeniedPage />} /><Route path="/*" element={isAuthenticated ? <PrivateRoutes /> : <Navigate to="/login" replace />} /></Routes></BrowserRouter>;
};
export default AppRoutes;