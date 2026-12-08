import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import equipmentRoutes from './routes/equipmentRoutes';
import { MW_AUTH } from './middleware/auth';
import { MW_RBAC } from './middleware/rbac';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/equipments', equipmentRoutes);

// Ruta temporal de prueba del orden de filtros (MW_AUTH → MW_RBAC → Zod)
app.get('/api/test-protected', MW_AUTH, MW_RBAC(['users:*']), (_req, res) => {
  res.json({ message: 'Acceso autorizado: sesión + rol activo + permisos válidos' });
});

// Manejo global de errores (debe ir después de todas las rutas)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server listening on :${PORT}`);
});