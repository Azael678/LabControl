# Plan de Desarrollo Detallado — LabControl

**Proyecto:** LabControl — Sistema Web de Gestión de Inventario y Préstamo de Equipos en Laboratorios Universitarios  
**Equipo:** 2 desarrolladores  
**Arquitectura:** Cliente-Servidor organizada por capas (Backend: Express + TypeScript en 3 capas; Frontend: React + Vite + TypeScript)  
**Stack:** Node.js/Express/TypeScript/Zod, PostgreSQL, Prisma ORM, React/Vite/TypeScript/Tailwind, JWT+Bcrypt, Docker Compose  
**Documentos base:** `ANALISIS_PROBLEMA.md`, `matriz_actores.md`, `PROPUESTA_ARQUITECTURA.md`, `PROPUESTA_STACK.md`

---

## Convenciones del Plan

- **Identificador:** T-XX (secuencial por fase)
- **Fases:** F1 (Entorno y BD), F2 (Backend por capas), F3 (Frontend por roles), F4 (Integración y Validación)
- **Dependencias:** Referencian IDs de tareas previas
- **Pruebas:** Demostrables por 2 personas sin herramientas extra (navegador, Postman/curl, Docker, logs)

---

## FASE 1 — Preparación Inicial del Entorno y la Base de Datos

### T-01: Inicializar repositorio, estructura de carpetas y Docker Compose base
**Descripción:** Crear la estructura del monorepo con carpetas `backend/` y `frontend/`, archivo `docker-compose.yml` que levante PostgreSQL, y scripts de arranque compartidos.
**Archivos a crear/modificar:**
- `docker-compose.yml` (raíz)
- `backend/package.json`, `backend/tsconfig.json`, `.env.example`
- `frontend/package.json`, `frontend/tsconfig.json`, `vite.config.ts`
- `.gitignore` (raíz)
- `README.md` (raíz, solo comandos de arranque)
**Dependencias:** Ninguna
**Resultado esperado:** `docker-compose up -d` levanta PostgreSQL sano; `npm install` funciona en ambas carpetas; estructura de carpetas lista para código.
**Criterios de fin:** Contenedor `db` en estado `healthy`; `npm run dev` (backend) y `npm run dev` (frontend) arrancan sin errores.
**Pruebas prácticas:** 
1. Ejecutar `docker-compose up -d` y verificar `docker ps` muestra `labcontrol-db` healthy.
2. En `backend/`: `npm install` → `npm run dev` muestra "Server listening on :3000".
3. En `frontend/`: `npm install` → `npm run dev` abre Vite en puerto 5173.