import { Router } from 'express';
import { dashboardController } from '../controllers/dashboardController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const router = Router();

router.get(
  '/student',
  MW_AUTH,
  MW_RBAC(['dashboard:read_own']),
  dashboardController.student
);

router.get(
  '/teacher',
  MW_AUTH,
  MW_RBAC(['dashboard:read_own']),
  dashboardController.teacher
);

router.get(
  '/lab-assistant',
  MW_AUTH,
  MW_RBAC(['dashboard:read_lab']),
  dashboardController.labAssistant
);

router.get(
  '/admin',
  MW_AUTH,
  MW_RBAC(['dashboard:read_global']),
  dashboardController.admin
);

export default router;
