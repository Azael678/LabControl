import { Router } from 'express';
import { historyController, historyValidation } from '../controllers/historyController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const router = Router();

router.get(
  '/equipment/:id',
  MW_AUTH,
  MW_RBAC(['history:read_all', 'history:read_lab']),
  historyValidation.idParam,
  historyController.equipment
);

router.get(
  '/student/:id',
  MW_AUTH,
  MW_RBAC(['history:read_all', 'history:read_own']),
  historyValidation.idParam,
  historyController.student
);

export default router;

