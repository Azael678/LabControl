export type Permission =
  | 'users:*'
  | 'users:read_teachers'
  | 'labs:*'
  | 'labs:read'
  | 'items:create'
  | 'items:read_all'
  | 'items:read_lab'
  | 'items:update'
  | 'items:status_admin'
  | 'items:delete_logic'
  | 'requests:create'
  | 'requests:read_own'
  | 'requests:cancel_own'
  | 'requests:read_directed'
  | 'requests:approve'
  | 'requests:reject'
  | 'requests:read_approved_lab'
  | 'requests:cancel_approved'
  | 'loans:deliver'
  | 'loans:return'
  | 'incidents:create'
  | 'incidents:read_own'
  | 'incidents:read_all'
  | 'incidents:resolve'
  | 'history:read_all'
  | 'history:read_lab'
  | 'history:read_own'
  | 'dashboard:read_own'
  | 'dashboard:read_lab'
  | 'dashboard:read_global';

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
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
    'items:read_lab',
    'requests:read_approved_lab',
    'loans:deliver',
    'loans:return',
    'requests:cancel_approved',
    'incidents:create',
    'history:read_lab',
    'dashboard:read_lab',
  ],
  'ACT-03': [
    'labs:read',
    'items:read_all',
    'requests:read_directed',
    'requests:approve',
    'requests:reject',
    'history:read_own',
    'dashboard:read_own',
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

export const hasPermission = (roleCode: string, required: Permission[]): boolean => {
  const rolePermissions = ROLE_PERMISSIONS[roleCode] ?? [];
  return required.every((perm) => rolePermissions.includes(perm));
};

export const hasAnyPermission = (roleCode: string, allowed: Permission[]): boolean => {
  const rolePermissions = ROLE_PERMISSIONS[roleCode] ?? [];
  return allowed.some((perm) => rolePermissions.includes(perm));
};
