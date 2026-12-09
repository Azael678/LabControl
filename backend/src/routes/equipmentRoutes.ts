import { Router } from 'express';
import {
  equipmentController,
  equipmentValidation,
} from '../controllers/equipmentController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const router = Router();

// Lectura: todos los roles autenticados (MW_AUTH -> MW_RBAC -> Zod)
router.get(
  '/',
  MW_AUTH,
  MW_RBAC(['items:read_all', 'items:read_lab']),
  equipmentValidation.query,
  equipmentController.list
);
router.get(
  '/:id',
  MW_AUTH,
  MW_RBAC(['items:read_all', 'items:read_lab']),
  equipmentValidation.idParam,
  equipmentController.getById
);

// Escritura: solo ACT-01 (MW_AUTH -> MW_RBAC -> Zod)
router.post(
  '/',
  MW_AUTH,
  MW_RBAC(['items:create']),
  equipmentValidation.create,
  equipmentController.create
);
router.patch(
  '/:id',
  MW_AUTH,
  MW_RBAC(['items:update']),
  equipmentValidation.idParam,
  equipmentValidation.update,
  equipmentController.update
);
router.patch(
  '/:id/status',
  MW_AUTH,
  MW_RBAC(['items:status_admin']),
  equipmentValidation.idParam,
  equipmentValidation.changeStatus,
  equipmentController.changeStatus
);

export default router;
