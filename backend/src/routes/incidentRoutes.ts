import { Router } from 'express';
import {
  incidentController,
  incidentValidation,
} from '../controllers/incidentController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const router = Router();

// Listar incidencias: según rol (ACT-01 todas, ACT-02 de su lab, ACT-04 propias)
router.get(
  '/',
  MW_AUTH,
  MW_RBAC(['incidents:read_all', 'incidents:read_own']),
  incidentController.list
);

// Cerrar incidencia: solo administrador (ACT-01)
router.patch(
  '/:id/resolve',
  MW_AUTH,
  MW_RBAC(['incidents:resolve']),
  incidentValidation.idParam,
  incidentValidation.resolve,
  incidentController.resolve
);

export default router;
