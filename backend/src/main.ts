import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes';
import equipmentRoutes from './routes/equipmentRoutes';
import userRoutes from './routes/userRoutes';
import labRoutes from './routes/labRoutes';
import loanRequestsRoutes, { loansRouter } from './routes/loanRoutes';
import incidentRoutes from './routes/incidentRoutes';
import dashboardRoutes from './routes/dashboardRoutes';
import historyRoutes from './routes/historyRoutes';
import rulesRoutes from './routes/rulesRoutes';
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
app.use('/api/users', userRoutes);
app.use('/api/laboratories', labRoutes);
app.use('/api/requests', loanRequestsRoutes);
app.use('/api/loans', loansRouter);
app.use('/api/incidents', incidentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/rules', rulesRoutes);

// Manejo global de errores (debe ir después de todas las rutas)
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server listening on :${PORT}`);
});


