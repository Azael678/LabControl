import { User as PrismaUser } from '@prisma/client';

export interface ExpressUser {
  id: number;
  email: string;
  name: string;
  role: string;
  laboratoryId: number | null;
}

declare global {
  namespace Express {
    interface User extends ExpressUser {}
    interface Request {
      user?: ExpressUser;
    }
  }
}

export {};