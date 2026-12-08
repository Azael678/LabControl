import { Router } from 'express';
import { authController } from '../controllers/authController';
import { MW_AUTH } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { loginSchema } from '../schemas/authSchemas';

const router = Router();

// Ruta pública: login
router.post('/login', validate(loginSchema, 'body'), authController.login);

// Ruta protegida: perfil del usuario autenticado
router.get('/me', MW_AUTH, authController.me);

export default router;