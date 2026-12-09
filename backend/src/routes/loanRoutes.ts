import { Router } from 'express';
import {
  loanController,
  loanValidation,
} from '../controllers/loanController';
import { MW_AUTH } from '../middleware/auth';
import { MW_RBAC } from '../middleware/rbac';

const requestsRouter = Router();

// Crear solicitud: estudiante (ACT-04)
requestsRouter.post(
  '/',
  MW_AUTH,
  MW_RBAC(['requests:create']),
  loanValidation.create,
  loanController.create
);

// Listar solicitudes: según rol en el servicio (ACT-01, ACT-02, ACT-03, ACT-04)
requestsRouter.get(
  '/',
  MW_AUTH,
  MW_RBAC(['requests:read_own', 'requests:read_directed', 'requests:read_approved_lab']),
  loanController.list
);

// Cancelar solicitud propia: estudiante (ACT-04)
requestsRouter.post(
  '/:id/cancel',
  MW_AUTH,
  MW_RBAC(['requests:cancel_own']),
  loanValidation.idParam,
  loanController.cancel
);

// Aprobar solicitud: docente asignado (ACT-03)
requestsRouter.post(
  '/:id/approve',
  MW_AUTH,
  MW_RBAC(['requests:approve']),
  loanValidation.idParam,
  loanController.approve
);

// Rechazar solicitud: docente asignado (ACT-03)
requestsRouter.post(
  '/:id/reject',
  MW_AUTH,
  MW_RBAC(['requests:reject']),
  loanValidation.idParam,
  loanValidation.reject,
  loanController.reject
);

// Cancelar solicitud aprobada no recogida: encargado (ACT-02)
requestsRouter.post(
  '/:id/cancel-by-assistant',
  MW_AUTH,
  MW_RBAC(['requests:cancel_approved']),
  loanValidation.idParam,
  loanValidation.cancelByAssistant,
  loanController.cancelByAssistant
);

export default requestsRouter;

// Router para /api/loans (entrega y devolución física)
const loansRouter = Router();

// Rutas fijas antes de rutas con :id
loansRouter.get(
  '/pending-delivery',
  MW_AUTH,
  MW_RBAC(['loans:deliver', 'loans:return']),
  loanController.pendingDelivery
);

loansRouter.get(
  '/active',
  MW_AUTH,
  MW_RBAC(['loans:deliver', 'loans:return']),
  loanController.active
);

// Entrega física: encargado (ACT-02)
loansRouter.post(
  '/:id/deliver',
  MW_AUTH,
  MW_RBAC(['loans:deliver']),
  loanValidation.idParam,
  loanValidation.deliver,
  loanController.deliver
);

// Devolución física: encargado (ACT-02)
loansRouter.post(
  '/:id/return',
  MW_AUTH,
  MW_RBAC(['loans:return']),
  loanValidation.idParam,
  loanValidation.return,
  loanController.returnLoan
);

export { loansRouter };

