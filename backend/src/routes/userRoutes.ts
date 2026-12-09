import { Router } from 'express';
import { userController, userValidation } from '../controllers/userController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const router = Router();

// Lectura de docentes activos: estudiantes (ACT-04) y administradores (ACT-01)
// Debe ir ANTES de cualquier ruta con parámetro :id
router.get(
  '/teachers',
  MW_AUTH,
  MW_RBAC(['users:read_teachers']),
  userController.getTeachers
);

// Administración de usuarios: solo ACT-01 (MW_AUTH -> MW_RBAC -> Zod)
router.get(
  '/',
  MW_AUTH,
  MW_RBAC(['users:*']),
  userController.list
);
router.get(
  '/:id',
  MW_AUTH,
  MW_RBAC(['users:*']),
  userValidation.idParam,
  userController.getById
);
router.post(
  '/',
  MW_AUTH,
  MW_RBAC(['users:*']),
  userValidation.create,
  userController.create
);
router.patch(
  '/:id',
  MW_AUTH,
  MW_RBAC(['users:*']),
  userValidation.idParam,
  userValidation.update,
  userController.update
);
router.patch(
  '/:id/status',
  MW_AUTH,
  MW_RBAC(['users:*']),
  userValidation.idParam,
  userValidation.setActive,
  userController.setActive
);
router.post(
  '/:id/reset-password',
  MW_AUTH,
  MW_RBAC(['users:*']),
  userValidation.idParam,
  userController.resetPassword
);

export default router;
