import { Router } from 'express';
import { labController, labValidation } from '../controllers/labController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const router = Router();

// Lectura: todos los usuarios autenticados (MW_AUTH -> MW_RBAC)
router.get(
  '/',
  MW_AUTH,
  MW_RBAC(['labs:read']),
  labController.list
);

// Escritura: solo ACT-01 (MW_AUTH -> MW_RBAC -> Zod)
router.post(
  '/',
  MW_AUTH,
  MW_RBAC(['labs:*']),
  labValidation.create,
  labController.create
);
router.patch(
  '/:id',
  MW_AUTH,
  MW_RBAC(['labs:*']),
  labValidation.idParam,
  labValidation.update,
  labController.update
);
router.patch(
  '/:id/toggle',
  MW_AUTH,
  MW_RBAC(['labs:*']),
  labValidation.idParam,
  labValidation.toggle,
  labController.toggleActive
);

export default router;
