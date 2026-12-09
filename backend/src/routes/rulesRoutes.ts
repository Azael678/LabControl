import { Router } from 'express';
import { rulesController } from '../controllers/rulesController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const router = Router();

router.get(
  '/block-status',
  MW_AUTH,
  MW_RBAC(['dashboard:read_own']),
  rulesController.blockStatus
);

export default router;
