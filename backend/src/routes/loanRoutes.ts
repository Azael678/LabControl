import { Router } from 'express';
import {
  loanController,
  loanValidation,
} from '../controllers/loanController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const router = Router();

// Crear solicitud: estudiante (ACT-04)
router.post(
  '/',
  MW_AUTH,
  MW_RBAC(['requests:create']),
  loanValidation.create,
  loanController.create
);

// Listar solicitudes: según rol en el servicio (ACT-01, ACT-02, ACT-03, ACT-04)
router.get(
  '/',
  MW_AUTH,
  MW_RBAC(['requests:read_own', 'requests:read_directed', 'requests:read_approved_lab']),
  loanController.list
);

// Cancelar solicitud propia: estudiante (ACT-04)
router.post(
  '/:id/cancel',
  MW_AUTH,
  MW_RBAC(['requests:cancel_own']),
  loanValidation.idParam,
  loanController.cancel
);

// Aprobar solicitud: docente asignado (ACT-03)
router.post(
  '/:id/approve',
  MW_AUTH,
  MW_RBAC(['requests:approve']),
  loanValidation.idParam,
  loanController.approve
);

// Rechazar solicitud: docente asignado (ACT-03)
router.post(
  '/:id/reject',
  MW_AUTH,
  MW_RBAC(['requests:reject']),
  loanValidation.idParam,
  loanValidation.reject,
  loanController.reject
);

export default router;
