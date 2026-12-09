# LabControl — Sistema Web de Gestión de Inventario y Préstamo de Equipos

## Comandos de arranque (desarrollo)

### 1. Levantar base de datos (PostgreSQL)
```bash
docker compose up -d db
```

### 2. Backend (puerto 3000)
```bash
cd backend
npm ci
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate:deploy
npm run db:seed
npm run dev
```

### 3. Frontend (puerto 5173)
```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

## Compilación

Backend:
```bash
cd backend
npm run build
npm start
```

Frontend:
```bash
cd frontend
npm run build
npm run preview
```

## Notas
- `docker-compose.yml` levanta PostgreSQL; el backend y el frontend se ejecutan localmente con los comandos anteriores.
- El backend expone `GET /health` en `http://localhost:3000/health`.
- El frontend está en `http://localhost:5173`.
- El backend toma sus variables de `backend/.env`; el frontend usa `VITE_API_BASE_URL` desde `frontend/.env`.
- Los valores de ejemplo son para desarrollo local. Cambia `JWT_SECRET` y las credenciales de PostgreSQL antes de desplegar.

## Credenciales iniciales de demostración

El seed crea las cuentas siguientes (cambia estas contraseñas en cualquier entorno compartido):

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador (ACT-01) | `admin@lab.com` | `Admin123!` |
| Encargado (ACT-02) | `encargado@lab.com` | `Encargado123!` |
| Docente (ACT-03) | `docente@lab.com` | `Docente123!` |
| Estudiante (ACT-04) | `estudiante@lab.com` | `Estudiante123!` |

## Contrato de API
La especificación completa de endpoints, códigos HTTP, enums y matriz de permisos está en [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).
