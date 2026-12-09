// Tipos compartidos alineados exactamente con docs/API_CONTRACT.md

export type UserRole = 'ACT-01' | 'ACT-02' | 'ACT-03' | 'ACT-04';

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  laboratoryId: number | null;
  activo: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: UserRole;
    laboratoryId: number | null;
  };
}

export interface MeResponse {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  laboratoryId: number | null;
  activo: boolean;
}

// Estados del backend (exactos según API_CONTRACT.md - sin eñe en Danado)
export type EquipmentStatus =
  | 'Disponible'
  | 'Reservado'
  | 'EnPrestamo'
  | 'Danado'
  | 'EnMantenimiento'
  | 'DadoDeBaja';

export type RequestStatus =
  | 'Pendiente'
  | 'Aprobada'
  | 'Rechazada'
  | 'Cancelada'
  | 'CanceladaPorEncargado';

export type LoanStatus =
  | 'Reservado'
  | 'EnPrestamo'
  | 'Devuelto'
  | 'ConIncidencia'
  | 'Cancelado';

export type IncidentStatus =
  | 'Abierta'
  | 'Cerrada';

// Entidades principales
export interface Equipment {
  id: number;
  codigoInstitucional: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  description: string;
  status: EquipmentStatus;
  statusReason: string | null;
  laboratoryId: number;
  createdAt: string;
  updatedAt: string;
}

export interface Laboratory {
  id: number;
  name: string;
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Request {
  id: number;
  equipmentId: number;
  teacherId: number;
  studentId: number;
  dueDate: string;
  reason: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  equipment?: Equipment;
  teacher?: User;
  student?: User;
}

export interface Loan {
  id: number;
  loanRequestId: number;
  equipmentId: number;
  studentId: number;
  deliveredBy: number | null;
  returnedBy: number | null;
  deliveredAt: string | null;
  returnedAt: string | null;
  dueDate: string;
  deliveryNotes: string | null;
  returnNotes: string | null;
  hasDamage: boolean;
  damageDescription: string | null;
  status: LoanStatus;
  createdAt: string;
  updatedAt: string;
  equipment?: Equipment;
  student?: User;
}

export interface Incident {
  id: number;
  loanId: number;
  equipmentId: number;
  studentId: number;
  reportedBy: number;
  resolvedBy: number | null;
  description: string;
  resolutionNotes: string | null;
  status: IncidentStatus;
  createdAt: string;
  resolvedAt: string | null;
  equipment?: Equipment;
  student?: User;
}

// Dashboard responses
export interface StudentDashboard {
  requests: Request[];
  activeLoans: Loan[];
  blockStatus: {
    blocked: boolean;
    reasons: string[];
  };
}

export interface TeacherDashboard {
  requests: Request[];
}

export interface LabAssistantDashboard {
  pendingDeliveryRequests: Request[];
  activeLoans: Loan[];
}

export interface AdminDashboard {
  equipmentStatusCounts: Partial<Record<EquipmentStatus, number>>;
  activeLoansCount: number;
  overdueLoansCount: number;
  openIncidentsCount: number;
}

export interface HistoryResponse {
  equipment?: Equipment;
  studentId?: number;
  requests: Request[];
  loans: Loan[];
  incidents: Incident[];
}

// Error types
export interface ApiError {
  error: string;
  code: string;
  details?: Array<{
    path: string;
    message: string;
  }>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Permisos por rol (según matriz_actores.md y API_CONTRACT.md)
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  'ACT-01': [
    'users:*',
    'users:read_teachers',
    'labs:*',
    'labs:read',
    'items:create',
    'items:read_all',
    'items:update',
    'items:status_admin',
    'items:delete_logic',
    'incidents:read_all',
    'incidents:resolve',
    'history:read_all',
    'dashboard:read_global',
  ],
  'ACT-02': [
    'labs:read',
    'requests:read_approved_lab',
    'loans:deliver',
    'loans:return',
    'requests:cancel_approved',
    'incidents:create',
    'items:read_lab',
    'history:read_lab',
    'dashboard:read_lab',
  ],
  'ACT-03': [
    'labs:read',
    'requests:read_directed',
    'requests:approve',
    'requests:reject',
    'items:read_all',
    'dashboard:read_own',
    'history:read_own',
  ],
  'ACT-04': [
    'users:read_teachers',
    'labs:read',
    'items:read_all',
    'requests:create',
    'requests:read_own',
    'requests:cancel_own',
    'incidents:read_own',
    'history:read_own',
    'dashboard:read_own',
  ],
};

// Rutas iniciales por rol
export const ROLE_INITIAL_ROUTES: Record<UserRole, string> = {
  'ACT-01': '/admin/dashboard',
  'ACT-02': '/lab-assistant/dashboard',
  'ACT-03': '/teacher/dashboard',
  'ACT-04': '/student/dashboard',
};

// Etiquetas de roles para UI
export const ROLE_LABELS: Record<UserRole, string> = {
  'ACT-01': 'Administrador',
  'ACT-02': 'Encargado de Laboratorio',
  'ACT-03': 'Docente',
  'ACT-04': 'Estudiante',
};
