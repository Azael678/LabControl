// Servicio de Dashboards — /api/dashboard
import api from './api';

import type { AdminDashboard, LabAssistantDashboard, StudentDashboard, TeacherDashboard } from '../types/api';

export const dashboardService = {
  // GET /api/dashboard/student (ACT-04)
  student: async (): Promise<StudentDashboard> => {
    const response = await api.get('/dashboard/student');
    return response.data;
  },

  // GET /api/dashboard/teacher (ACT-03)
  teacher: async (): Promise<TeacherDashboard> => {
    const response = await api.get('/dashboard/teacher');
    return response.data;
  },

  // GET /api/dashboard/lab-assistant (ACT-02)
  labAssistant: async (): Promise<LabAssistantDashboard> => {
    const response = await api.get('/dashboard/lab-assistant');
    return response.data;
  },

  // GET /api/dashboard/admin (ACT-01)
  admin: async (): Promise<AdminDashboard> => {
    const response = await api.get('/dashboard/admin');
    return response.data;
  },
};