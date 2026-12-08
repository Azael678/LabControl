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

### T-01: Estructura del proyecto y Docker Compose base (PostgreSQL)
**Descripción:** Crear la estructura del monorepo con carpetas `backend/` y `frontend/`, archivo `docker-compose.yml` que levante PostgreSQL con healthcheck, y scripts de arranque compartidos.
**Archivos a crear/modificar:**
- `docker-compose.yml` (raíz)
- `backend/package.json`, `backend/tsconfig.json`, `.env.example`
- `frontend/package.json`, `frontend/tsconfig.json`, `vite.config.ts`
- `.gitignore` (raíz)
- `README.md` (raíz, solo comandos de arranque)
**Dependencias:** Ninguna
**Resultado esperado:** `docker-compose up -d` levanta PostgreSQL sano; `npm install` funciona en ambas carpetas; estructura de carpetas lista para código.
**Criterios de fin:** Contenedor `db` en estado `healthy`; `npm run dev` (backend) y `npm run dev` (frontend) arrancan sin errores (aunque aún no hagan nada).
**Pruebas prácticas:** 
1. Ejecutar `docker-compose up -d` y verificar `docker ps` muestra `labcontrol-db` healthy.
2. En `backend/`: `npm install` → `npm run dev` muestra "Server listening on :3000".
3. En `frontend/`: `npm install` → `npm run dev` abre Vite en puerto 5173.

---

### T-02: Modelo Prisma y migración inicial (agregando el índice único parcial editando el SQL de la migración, sobre la tabla de solicitudes/préstamos)
**Descripción:** Definir `prisma/schema.prisma` con todos los modelos del dominio: `User`, `Role`, `Laboratory`, `Equipment`, `EquipmentStatus`, `LoanRequest`, `RequestStatus`, `Loan`, `LoanStatus`, `Incident`, `IncidentStatus`. Incluir enums, llaves foráneas, unicidad, `NOT NULL`, campos de auditoría (`createdBy`, `createdAt`, `updatedAt`). **Los índices parciales únicos para `RN-02`/`RNF-02` (único `EquipmentId` donde `Loan.status IN ('Reservado','EnPrestamo')` y equivalente para `LoanRequest`) NO se pueden declarar directamente en el schema de Prisma; se agregarán editando el archivo SQL de la migración generada.**
**Archivos a crear/modificar:**
- `backend/prisma/schema.prisma`
**Dependencias:** T-01
**Resultado esperado:** Esquema Prisma que al migrar crea tablas con integridad referencial estricta, baja lógica (`Equipment.status = 'DadoDeBaja'`), trazabilidad inmutable. Los índices parciales se añaden manualmente en la migración SQL sobre la tabla `Loan` (y `LoanRequest` si aplica).
**Criterios de fin:** `npx prisma migrate dev --name init` aplica sin errores; `npx prisma db pull` coincide; inspección confirma FKs, UNIQUE, CHECK. Tras editar la migración SQL y aplicar, se verifica el índice parcial en la tabla de préstamos/solicitudes.
**Pruebas prácticas:**
1. Ejecutar migración y ver `prisma/migrations/` generada.
2. Editar el archivo SQL de la migración para añadir `CREATE UNIQUE INDEX unique_active_loan_per_equipment ON "Loan" ("equipmentId") WHERE status IN ('Reservado','EnPrestamo');` (y equivalente para `LoanRequest` si aplica) y volver a migrar.
3. En psql: `\d "Loan"` muestra índice parcial `unique_active_loan_per_equipment`.
4. Intentar `INSERT` duplicado en `Equipment.codigoInstitucional` → error UNIQUE.
5. Intentar `INSERT` en `Loan` con mismo `equipmentId` y status activo → error índice parcial.

---

### T-03: Seed idempotente (4 usuarios por rol, laboratorios y equipos, repetible sin errores ni duplicados)
**Descripción:** Crear `prisma/seed.ts` que inserte: 4 usuarios (`admin@lab.com`/`Admin123!` rol `ACT-01`, `encargado@lab.com`/`Encargado123!` rol `ACT-02`, `docente@lab.com`/`Docente123!` rol `ACT-03`, `estudiante@lab.com`/`Estudiante123!` rol `ACT-04`), 2 laboratorios, 6-8 equipos con estados variados (`Disponible`, `EnMantenimiento`, `DadoDeBaja`), y 0 préstamos/incidencias iniciales. Contraseñas hasheadas con Bcrypt (cost 10). **El seed debe ser idempotente: si los registros ya existen (ej. al reiniciar Docker), no debe marcar error ni duplicar usuarios o equipos (usar `upsert` o `findFirst` antes de crear).**
**Archivos a crear/modificar:**
- `backend/prisma/seed.ts`
- `backend/package.json` (script `db:seed`)
**Dependencias:** T-02
**Resultado esperado:** `npm run db:seed` inserta datos coherentes; los 4 usuarios pueden hacer login; equipos tienen laboratorio asignado y código único. Re-ejecutar el seed no duplica datos.
**Criterios de fin:** Seed ejecuta sin errores; `SELECT * FROM "User"` muestra 4 filas con `roleId` correctos y `password` hasheado; `Equipment` tiene 6-8 filas con `laboratoryId` válido. Segundo `npm run db:seed` termina limpio.
**Pruebas prácticas:**
1. `npm run db:seed` → "Seeding finished".
2. Verificar en BD: 4 usuarios, 2 labs, ≥6 equipos.
3. Probar hash: `node -e "console.log(require('bcrypt').compareSync('Admin123!', '<hash-del-admin>'))"` → `true`.
4. Ejecutar `npm run db:seed` de nuevo → sin errores, mismos conteos.

---

## FASE 2 — Servidor en 3 Capas (Controlador, Servicio, Repositorio)

### T-04: Login con JWT y Bcrypt + filtros en orden obligatorio (sesión y cuenta activa/rol en BD -> permiso del rol -> validación Zod). Sin `/auth/register`.
**Descripción:** 
- `POST /api/auth/login` → valida credenciales con Bcrypt, genera JWT (payload: `userId`, `role`, `iat`, `exp` 8h), firma con `JWT_SECRET`, devuelve `{ token, user: { id, email, role, name } }`.
- **MW_AUTH**: extrae `Authorization: Bearer <token>`, verifica firma/expiración, consulta `User` por `userId` en BD, adjunta `req.user = { id, role, email, name }` si `activo === true`; sino `401`.
- **MW_RBAC(permisosRequeridos[])**: recibe array de permisos (ej. `['items:create']`), chequea `req.user.role` contra mapa de permisos de `matriz_actores.md`; `403` si no tiene.
- **Zod**: schemas base para `login`, `pagination`, `idParam`.
- **Orden obligatorio en rutas protegidas**: 1) MW_AUTH (sesión + BD activa), 2) MW_RBAC (permiso), 3) Zod (datos).
**Archivos a crear/modificar:**
- `backend/src/middleware/auth.ts` (MW_AUTH)
- `backend/src/middleware/rbac.ts` (MW_RBAC + mapa de permisos por rol)
- `backend/src/middleware/validate.ts` (wrapper Zod)
- `backend/src/controllers/authController.ts`
- `backend/src/routes/authRoutes.ts`
- `backend/src/services/authService.ts`
- `backend/src/utils/permissions.ts` (mapa rol→permisos exacto de matriz_actores.md)
- `backend/src/schemas/authSchemas.ts` (Zod)
**Dependencias:** T-03
**Resultado esperado:** Login devuelve JWT; peticiones con token válido y usuario activo pasan MW_AUTH; peticiones con token válido pero sin permiso devuelven `403`; token expirado/inválido → `401`; body inválido → `400` con detalles Zod.
**Criterios de fin:** 
- `POST /api/auth/login` con credenciales seed → 200 + token.
- `GET /api/test-protected` (ruta de prueba con `MW_AUTH` + `MW_RBAC(['users:*'])`) → 200 con admin, 403 con estudiante, 401 sin token.
- Zod rechaza `email` inválido en login → 400 `{ errors: [...] }`.
**Pruebas prácticas (2 personas, navegador + curl/Postman):**
1. Login admin → copia token → `curl -H "Authorization: Bearer <token>" localhost:3000/api/test-protected` → 200.
2. Login estudiante → mismo endpoint → 403.
3. Token alterado → 401.
4. Login con JSON malformed → 400 Zod.

---

### T-05: Fijación de contratos de API entre los dos integrantes (rutas, códigos HTTP y respuestas en `README.md`)
**Descripción:** Documentar en `README.md` (o `docs/API_CONTRACT.md`) el contrato completo de la API REST antes de implementar los servicios: endpoints, métodos HTTP, parámetros de ruta/query, cuerpo de petición (JSON), códigos de respuesta esperados (200, 201, 400, 401, 403, 404, 409), estructura de respuestas de éxito y error. Este contrato **no cambia** salvo acuerdo explícito por escrito entre los dos integrantes.
**Archivos a crear/modificar:**
- `README.md` (sección "Contrato de API") o `docs/API_CONTRACT.md`
**Dependencias:** T-04
**Resultado esperado:** Contrato escrito y acordado que permite al Desarrollador B (Frontend) empezar a construir pantallas con mocks mientras el Desarrollador A (Backend) implementa los servicios.
**Criterios de fin:** Documento con todos los endpoints listados, códigos HTTP, formatos JSON de request/response, y matriz de permisos por endpoint según `matriz_actores.md`.
**Pruebas prácticas:**
1. Revisión cruzada: cada integrador lee el contrato y confirma que entiende cada endpoint y sus códigos de error.
2. Verificar que todos los RF-01 a RF-15 tienen al menos un endpoint asignado.

---

### T-06: CRUD de equipos y baja lógica (RN-07: permite dar de baja equipos con historial siempre que no tengan reserva/préstamo activo ni incidencia abierta). Incluye aquí que Zod valida formato (400) y la base de datos detecta códigos de equipo duplicados (409).
**Descripción:** 
- `EquipmentService`: `createEquipment`, `updateEquipment`, `changeStatusAdmin` (Admin: `Disponible`↔`EnMantenimiento`↔`DadoDeBaja`), `listEquipments` (filtros: lab, category, status, código, nombre), `getEquipmentById`.
- **Regla RN-07 (baja lógica)**: `changeStatusAdmin` a `DadoDeBaja` **SÍ está permitido si el equipo tiene historial** (préstamos/incidencias previos); eso es precisamente para qué existe el estado — retirar equipos con historial sin borrarlos. **Lo que debe impedir la baja es que el equipo tenga una reserva o préstamo activo EN ESE MOMENTO, o una incidencia abierta.**
- **Regla RN-02**: `createEquipment` valida código único.
- **Zod valida formato de datos (400)**; los duplicados de código los detecta la BD (constraint UNIQUE) y devuelven error **409**, no 400.
**Archivos a crear/modificar:**
- `backend/src/services/equipmentService.ts`
- `backend/src/schemas/equipmentSchemas.ts` (Zod)
- `backend/src/controllers/equipmentController.ts`
- `backend/src/routes/equipmentRoutes.ts` (protegidos con MW_AUTH + MW_RBAC)
- `backend/src/repositories/equipmentRepository.ts`
**Dependencias:** T-04, T-05
**Resultado esperado:** Endpoints CRUD equipos funcionan con RBAC correcto; Admin crea/edita/baja lógica; otros roles solo lectura; validaciones Zod en create/update; baja lógica respeta RN-07 (permite con historial, bloquea si activo/reservado/incidencia abierta); duplicados dan 409.
**Criterios de fin:**
- Admin: POST `/api/equipments` → 201; GET `/api/equipments` → 200 con lista; POST `/api/equipments` (estudiante) → 403.
- Baja lógica equipo **con historial** → 200 status `DadoDeBaja` (RN-07 cumplida).
- Baja lógica equipo **con préstamo activo/reserva/incidencia abierta** → 409 "No se puede dar de baja: equipo en uso o con incidencia abierta".
- POST `/api/equipments` con código duplicado → 409 "Recurso duplicado" (BD), no 400 Zod.
**Pruebas prácticas:**
1. Admin crea lab "Lab A" → GET `/api/laboratories` lo muestra.
2. Admin crea equipo "EQ-001" en Lab A → visible en catálogo.
3. Estudiante intenta crear equipo → 403.
4. Admin da de baja equipo **con préstamos previos** → status `DadoDeBaja` (correcto RN-07).
5. Admin intenta dar de baja equipo **actualmente en préstamo** → 409.
6. POST duplicado → 409 claro.

---

### T-07: Gestión de usuarios (RF-02) y laboratorios (RF-03) por el Administrador
**Descripción:** 
- `UserService`: `createUser`, `updateUser`, `suspendUser`, `resetPassword`, `listUsers` (solo Admin). Valida unicidad email, rol válido, Bcrypt en create/reset.
- `LaboratoryService`: `createLab`, `updateLab`, `toggleActive`, `listLabs` (Admin create/update/toggle; todos read).
**Archivos a crear/modificar:**
- `backend/src/services/userService.ts`, `laboratoryService.ts`
- `backend/src/schemas/userSchemas.ts`, `labSchemas.ts` (Zod)
- `backend/src/controllers/userController.ts`, `labController.ts`
- `backend/src/routes/userRoutes.ts`, `labRoutes.ts` (protegidos con MW_AUTH + MW_RBAC)
- `backend/src/repositories/userRepository.ts`, `laboratoryRepository.ts`
**Dependencias:** T-04, T-05
**Resultado esperado:** Admin gestiona usuarios (CRUD completo + reset password + activar/suspender) y laboratorios (CRUD + toggle activo); validaciones Zod; RBAC estricto (solo Admin escribe, todos leen laboratorios).
**Criterios de fin:**
- Admin: POST `/api/users` → 201; PATCH `/api/users/:id` → 200; POST `/api/users/:id/reset-password` → 200; POST `/api/laboratories` → 201.
- Estudiante: GET `/api/laboratories` → 200; POST `/api/users` → 403.
- Reset password genera temporal y se muestra una sola vez en respuesta.
**Pruebas prácticas:**
1. Admin crea 2 usuarios (docente, encargado) → login funciona con credenciales generadas.
2. Admin suspende usuario → login da 401 "cuenta inactiva".
3. Admin crea lab "Lab B" → visible en select de equipos.

---

### T-08: Rutas del Estudiante (RF-06, RF-07): crear solicitud (validando bloqueo RN-01) y cancelar solicitud propia antes de la entrega
**Descripción:** 
- `POST /api/requests` → Estudiante: valida `RulesEngine.getStudentBlockStatus` (RN-01), equipo `Disponible` (RN-02), crea `LoanRequest` `Pendiente` con `teacherId`, `dueDate`, `reason`.
- `POST /api/requests/:id/cancel` → Estudiante: solo si `Pendiente` o `Aprobada` y sin entrega; libera equipo si `Aprobada` (vuelve a `Disponible`).
- `GET /api/requests` → lista solicitudes propias con estados.
**Archivos a crear/modificar:**
- `backend/src/services/loanRequestService.ts`
- `backend/src/schemas/loanSchemas.ts` (Zod: createRequest, cancel)
- `backend/src/controllers/loanController.ts`
- `backend/src/routes/loanRoutes.ts` (rutas de estudiante)
- `backend/src/repositories/loanRequestRepository.ts`
- `backend/src/services/rulesEngine.ts`
**Dependencias:** T-04, T-05, T-06
**Resultado esperado:** Estudiante crea solicitud válida → 201; solicitud con equipo no disponible o estudiante bloqueado → 403/409 con motivo claro; cancelación antes de entrega → 200, equipo liberado. En T-08 se crea `backend/src/services/rulesEngine.ts` con la lógica base de bloqueo (RN-01) y vencimientos (RN-08); en T-12 se completa para paneles e historial.
**Criterios de fin:**
- Login estudiante → POST `/api/requests` (equipo disponible, sin bloqueo) → 201.
- Estudiante con préstamo vencido → POST `/api/requests` → 403 "Bloqueado: Préstamo vencido EQ-001".
- Estudiante con incidencia abierta → POST `/api/requests` → 403 "Bloqueado: Incidencia abierta INC-05".
- Cancelar solicitud `Aprobada` sin entrega → 200, equipo `Disponible`.
- Intentar cancelar tras entrega → 400 "No se puede cancelar: ya entregado".
**Pruebas prácticas:**
1. Estudiante nuevo → solicita EQ-001 → `Pendiente`.
2. Admin crea préstamo vencido en BD → estudiante recarga → 403 con reason.
3. Cancelar solicitud aprobada no entregada → equipo vuelve `Disponible`.

---

### T-09: Rutas del Docente (RF-08, RNF-02): aprobar con transacción usando aislamiento normal de PostgreSQL y bloqueo de fila explícito (sin `Serializable`), y rechazar con motivo obligatorio
**Descripción:** 
- `POST /api/requests/:id/approve` → Docente (dueño de la solicitud): **transacción atómica** con `lockEquipmentForUpdate` (SELECT ... FOR UPDATE), valida `Disponible`, pone solicitud `Aprobada`, equipo `Reservado`, crea `Loan` `Reservado`.
- `POST /api/requests/:id/reject` → Docente: solicitud `Rechazada` (requiere `reason` en body), equipo vuelve `Disponible` si estaba `Reservado`.
- `GET /api/requests/directed` → lista solicitudes dirigidas al docente autenticado.
**Archivos a crear/modificar:**
- `backend/src/services/loanRequestService.ts` (métodos approve, reject)
- `backend/src/schemas/loanSchemas.ts` (Zod: approve, reject)
- `backend/src/controllers/loanController.ts`
- `backend/src/routes/loanRoutes.ts` (rutas de docente)
- `backend/src/data/transactionManager.ts` (runInTransaction con aislamiento por defecto + lockEquipmentForUpdate)
- `backend/src/repositories/loanRequestRepository.ts`, `loanRepository.ts`
**Dependencias:** T-04, T-05, T-06, T-08
**Resultado esperado:** Docente aprueba → transacción atómica con bloqueo fila, equipo `Reservado`, loan `Reservado`; segundo docente intenta aprobar otra solicitud mismo equipo → 409 Conflict (RNF-02); rechazar exige motivo → 200, equipo `Disponible`.
**Criterios de fin:**
- Docente dueño aprueba solicitud `Pendiente` → 200, equipo `Reservado`.
- Segundo docente aprueba otra solicitud del mismo equipo → 409 "Equipo ya no disponible".
- Rechazar sin `reason` → 400 Zod; con `reason` → 200, solicitud `Rechazada`, equipo `Disponible`.
- Docente no dueño intenta aprobar → 403.
**Pruebas prácticas:**
1. Docente A aprueba solicitud dirigida a él → 200.
2. Docente B intenta aprobar otra solicitud del mismo equipo → 409.
3. Rechazar con motivo → 200, motivo guardado en BD.

---

### T-10: Rutas del Encargado (RF-09, RF-10, RF-12): entrega física, devolución con o sin daño (creando la incidencia dentro de la misma devolución, sin ruta separada `POST /incidents/:loanId`) y cancelación de solicitudes aprobadas no recogidas sin plazos inventados
**Descripción:** 
- `POST /api/loans/:id/deliver` → Encargado (lab del equipo): transacción atómica, valida `Loan.status === 'Reservado'`, pone `Loan.status = 'EnPrestamo'`, `Equipment.status = 'EnPrestamo'`, guarda `deliveryNotes`, `deliveredBy`, `deliveredAt`.
- `POST /api/loans/:id/return` → Encargado: transacción atómica, valida `EnPrestamo`, si `hasDamage=true` → `Equipment.status = 'Dañado'`, crea `Incident` `Abierta` vinculada a loan+estudiante (RN-06) **dentro de la misma transacción**; si no daño → `Equipment.status = 'Disponible'`, `Loan.status = 'Devuelto'`.
- `POST /api/requests/:id/cancel-by-assistant` → Encargado: solo si `Aprobada` y sin entrega; libera equipo. **Sin plazos fijos (no 24h).**
- `GET /api/loans/pending-delivery` → solicitudes aprobadas de su lab pendientes de entrega.
- `GET /api/loans/active` → préstamos activos de su lab.
**Archivos a crear/modificar:**
- `backend/src/services/loanService.ts` (deliver, return, cancelByAssistant)
- `backend/src/schemas/loanSchemas.ts` (Zod: deliver, return, cancelByAssistant)
- `backend/src/controllers/loanController.ts`
- `backend/src/routes/loanRoutes.ts` (rutas de encargado)
- `backend/src/repositories/loanRepository.ts`, `incidentRepository.ts`
- `backend/src/services/incidentService.ts` (solo create interno, resolve, list)
**Dependencias:** T-04, T-05, T-06, T-09
**Resultado esperado:** Encargado entrega → loan `EnPrestamo`, equipo `EnPrestamo`; devolución sin daño → loan `Devuelto`, equipo `Disponible`; devolución con daño → loan `ConIncidencia`, equipo `Dañado`, incidencia `Abierta` (en misma transacción); cancelar no reclamada → solicitud `CanceladaPorEncargado`, equipo `Disponible`.
**Criterios de fin:**
- Encargado entrega préstamo `Reservado` → 200, loan `EnPrestamo`.
- Encargado devuelve sin daño → 200, loan `Devuelto`, equipo `Disponible`.
- Encargado devuelve con daño (`hasDamage=true`, `damageDescription`) → 200, loan `ConIncidencia`, equipo `Dañado`, incidencia creada.
- Encargado cancela aprobada no entregada → 200, solicitud `CanceladaPorEncargado`, equipo `Disponible`.
- Intentar entregar loan no `Reservado` → 400.
**Pruebas prácticas:**
1. Flujo completo: Estudiante solicita → Docente aprueba → Encargado entrega → Encargado devuelve sin daño → todo limpio.
2. Misma flow pero devolución con daño → incidencia creada, equipo `Dañado`.
3. Encargado cancela aprobada no recogida → equipo `Disponible`.

---

### T-11: Consulta y cierre administrativo de incidencias por el Administrador (RF-14)
**Descripción:** 
- `PATCH /api/incidents/:id/resolve` → Admin: valida `newEquipmentStatus IN ('Disponible','EnMantenimiento','DadoDeBaja')`, pone `Incident.status = 'Cerrada'`, `resolvedBy`, `resolvedAt`, actualiza `Equipment.status = newEquipmentStatus` (respeta RN-07 si `DadoDeBaja`).
- `GET /api/incidents` → Admin ve todas; Encargado ve de su lab; Estudiante ve propias.
**Archivos a crear/modificar:**
- `backend/src/services/incidentService.ts` (resolve, list)
- `backend/src/schemas/incidentSchemas.ts` (Zod: resolve)
- `backend/src/controllers/incidentController.ts`
- `backend/src/routes/incidentRoutes.ts` (PATCH resolve, GET list)
**Dependencias:** T-04, T-05, T-10
**Resultado esperado:** Admin cierra incidencia cambiando estado del equipo; bloqueo estudiante se levanta automáticamente al cerrar (via RulesEngine).
**Criterios de fin:**
- Admin PATCH `/incidents/:id/resolve` con `newEquipmentStatus: 'Disponible'` → 200, incidencia `Cerrada`, equipo `Disponible`.
- Estudiante antes bloqueado por esa incidencia → GET `/api/rules/block-status` → `blocked: false`.
- Admin intenta `newEquipmentStatus: 'Inexistente'` → 400 Zod.
**Pruebas prácticas:**
1. Admin cierra incidencia → equipo vuelve `Disponible`.
2. Estudiante intenta nueva solicitud → 201 (ya no bloqueado).

---

### T-12: Consultas de historial por rol (RF-15), cálculo dinámico de préstamos vencidos (RN-08) y bloqueo automático (ACT-SYS, RN-01)
**Descripción:** 
- `RulesEngine` (clase estática): `isLoanOverdue(loan)` → `loan.status === 'EnPrestamo' && loan.dueDate < new Date()`; `getStudentBlockStatus(studentId)` → consulta préstamos vencidos + incidencias abiertas; `getEquipmentAvailability(equipmentId)` → estado real considerando préstamos activos.
- Endpoints dashboard:
  - `GET /api/dashboard/student` → solicitudes propias, préstamos activos/vencidos, bloqueo actual.
  - `GET /api/dashboard/teacher` → solicitudes dirigidas (pendientes, autorizadas, rechazadas).
  - `GET /api/dashboard/lab-assistant` → aprobadas pendientes de entrega (su lab), préstamos activos (su lab), devoluciones pendientes.
  - `GET /api/dashboard/admin` → resumen global (equipos por estado, préstamos vencidos, incidencias abiertas).
- Endpoints historial:
  - `GET /api/history/equipment/:id` → Admin: cronológico completo.
  - `GET /api/history/student/:id` → Admin + Estudiante (propio).
**Archivos a crear/modificar:**
- `backend/src/services/rulesEngine.ts`
- `backend/src/services/dashboardService.ts`, `historyService.ts`
- `backend/src/controllers/dashboardController.ts`, `historyController.ts`
- `backend/src/routes/dashboardRoutes.ts`, `historyRoutes.ts`
- `backend/src/schemas/rulesSchemas.ts` (si aplica)
**Dependencias:** T-04, T-05, T-06, T-08, T-09, T-10, T-11
**Resultado esperado:** Cada rol ve exactamente su dashboard/historial; Admin ve todo; vencimiento y bloqueo calculados dinámicamente en consulta (sin banderas ni jobs).
**Criterios de fin:**
- Login estudiante → GET `/api/dashboard/student` → muestra sus datos + `blocked: true/false` con reasons.
- Login docente → GET `/api/dashboard/teacher` → solo solicitudes dirigidas a él.
- Login encargado → GET `/api/dashboard/lab-assistant` → solo su laboratorio.
- Login admin → GET `/api/dashboard/admin` → conteos globales correctos.
- Admin ve historial de equipo con 3 préstamos previos → lista cronológica completa con actor, timestamp, notas.
**Pruebas prácticas:**
1. Crear datos variados con los 4 usuarios → cada dashboard muestra solo lo correspondiente.
2. Préstamo con `dueDate` ayer → `isLoanOverdue === true` → bloqueo en dashboard estudiante.
3. Ver historial equipo → 5+ eventos cronológicos con actor/fecha/notas.

---

### T-13: Manejo global de errores controlados (RNF-04)
**Descripción:** Middleware `errorHandler` final en Express: captura `ZodError` → 400 `{ errors }`; `Prisma.P2003` (FK) → 400 "Referencia inválida"; `Prisma.P2002` (UNIQUE) → 409 "Recurso duplicado"; `Prisma.P2034` (transacción fallida) → 409 "Conflicto de concurrencia"; errores custom `AppError(code, message, status)` → status + message; demás → 500 "Error interno" (log completo en consola). Agregar `requestId` (UUID) a cada request para trazabilidad en logs.
**Archivos a crear/modificar:**
- `backend/src/middleware/errorHandler.ts`
- `backend/src/middleware/requestId.ts`
- `backend/src/utils/AppError.ts`
- `backend/src/main.ts` (app setup: middlewares globales, rutas, errorHandler al final)
**Dependencias:** T-04, T-05
**Resultado esperado:** Todas las rutas devuelven códigos HTTP correctos, mensajes claros, sin stack traces en producción; logs incluyen `requestId`.
**Criterios de fin:**
- Provocar error Zod → 400 estructurado.
- Provocar FK inválida → 400 "Referencia inválida: equipmentId no existe".
- Provocar UNIQUE duplicado → 409 "Recurso duplicado: código institucional ya existe".
- Provocar error 500 real (ej. BD caída) → 500 genérico, log con requestId.
**Pruebas prácticas:**
1. POST `/api/equipments` con `laboratoryId` inexistente → 400 claro.
2. POST `/api/equipments` con código duplicado → 409 claro.
3. Ver logs en consola: `[requestId: abc-123] POST /api/equipments 409 45ms`.

---

## FASE 3 — Pantallas Web (Axios + hooks básicos de React, sin React Query)

### T-14: Pantalla `/login`, Axios con token, cierre automático ante 401 y protección de rutas por rol
**Descripción:** 
- `src/main.tsx`, `App.tsx`, `vite-env.d.ts`.
- `src/api/axios.ts`: instancia Axios con `baseURL`, interceptor `request` adjunta `Authorization: Bearer <token>` del localStorage, interceptor `response` 401 → logout + redirect `/login`.
- `src/context/AuthContext.tsx`: `user`, `token`, `login(credentials)`, `logout()`, `refreshUser()` (GET `/api/auth/me` si existe), persistencia en localStorage.
- `src/hooks/useAuth.ts`: hook tipado.
- `src/router/AppRoutes.tsx`: `BrowserRouter`, `Routes`, `ProtectedRoute` (recibe `allowedRoles[]`), rutas públicas (`/login`) y privadas por rol.
- `src/components/ui/` (Button, Input, Select, Table, Modal, Badge, Card, Spinner) — componentes base reutilizables.
- `tailwind.config.js` + `postcss.config.js` (si Tailwind) o `src/styles/` (CSS Modules).
**Archivos a crear/modificar:**
- `frontend/package.json` (deps: `axios`, `react-router-dom`, `zod`, `date-fns`, `lucide-react` para iconos)
- `frontend/src/` (estructura completa arriba)
- `frontend/index.html`
**Dependencias:** T-01 (estructura frontend), T-04 (backend login endpoint), T-05 (contrato API fijado)
**Resultado esperado:** App arranca (`npm run dev`); `/login` muestra formulario; login exitoso redirige a dashboard según rol; token persiste en recarga; 401 en API → logout automático.
**Criterios de fin:**
- `npm run dev` → Vite listo en 5173.
- Login con 4 usuarios seed → cada uno aterriza en su dashboard correspondiente.
- Recargar página → sesión persiste.
- Esperar 8h (o cambiar `exp` en JWT a 1min para test) → 401 → redirect `/login`.
**Pruebas prácticas:**
1. Abrir `localhost:5173` → form login.
2. Login admin → ve `/admin/dashboard`.
3. Login estudiante → ve `/student/dashboard`.
4. Cerrar pestaña, reabrir → sigue logueado.
5. Modificar token en localStorage a basura → recargar → redirect login.

---

### T-15: Pantallas del Estudiante
**Descripción:** Vistas `allowedRoles: ['ACT-04']`:
- `/student/dashboard`: 3 secciones: (1) **Mi Estado** — badge "Bloqueado" si `RulesEngine` dice bloqueado (con reasons), else "Habilitado"; (2) **Solicitudes Propias** — tabla: equipo, lab, fecha compromiso, estado (Pendiente/Aprobada/Rechazada/Cancelada/CanceladaPorEncargado/EnPrestamo/Devuelto/Vencido), botón "Cancelar" si `Pendiente` o `Aprobada` sin entrega; (3) **Préstamos Activos** — los `EnPrestamo` con badge "Vencido" si `dueDate < now`.
- `/student/catalog`: catálogo completo con filtros (lab, categoría, estado), muestra disponibilidad real (`Disponible` = puede solicitar); botón "Solicitar" → modal: selecciona docente (lista `/api/users?role=ACT-03`), fecha compromiso (date picker, min hoy), motivo académico (textarea requerido) → POST `/requests`.
- `/student/history`: historial cronológico completo (solicitudes, préstamos, incidencias, bloqueos).
- `/student/incidents`: incidencias propias (abiertas/cerradas) con detalles.
**Archivos a crear/modificar:**
- `frontend/src/features/student/` (pages, components, hooks, api)
- `frontend/src/api/studentApi.ts`
**Dependencias:** T-14, T-05, T-08, T-12
**Resultado esperado:** Estudiante ve disponibilidad real; no puede solicitar si bloqueado (botón deshabilitado + mensaje); modal solicitud valida campos; cancelación funciona antes de entrega; vencimiento se muestra en rojo.
**Criterios de fin:**
- Estudiante sin bloqueo → botón "Solicitar" activo → crea solicitud → aparece en "Solicitudes Propias" `Pendiente`.
- Estudiante con préstamo vencido → badge "Bloqueado: Préstamo vencido EQ-001", botón "Solicitar" deshabilitado en todo el catálogo.
- Cancelar solicitud `Aprobada` antes de entrega → solicitud `Cancelada`, equipo `Disponible`.
- Catálogo muestra estado real: `Reservado` (aprobado pendiente entrega), `EnPrestamo`, `Dañado`, `EnMantenimiento`, `DadoDeBaja`.
- Historial muestra cadena completa con fechas y actores.
**Pruebas prácticas:**
1. Estudiante nuevo → solicita equipo → ve `Pendiente`.
2. Admin crea préstamo vencido en BD → estudiante recarga → ve "Bloqueado", no puede solicitar.
3. Encargado entrega → estudiante ve `EnPrestamo` con fecha compromiso.
4. Fecha compromiso pasa → badge "Vencido" aparece automático.

---

### T-16: Pantallas del Docente
**Descripción:** Vistas `allowedRoles: ['ACT-03']`:
- `/teacher/dashboard`: tabla **Solicitudes Dirigidas a Mí** (filtro: Pendiente/Aprobada/Rechazada), columnas: estudiante, equipo, lab, fecha compromiso, motivo, acciones.
- **Acción "Autorizar"**: modal confirmación → POST `/requests/:id/approve` → toast "Aprobada", fila pasa a Aprobada.
- **Acción "Rechazar"**: modal **requiere motivo** (textarea obligatorio) → POST `/requests/:id/reject` con `{ reason }` → toast "Rechazada", fila pasa a Rechazada, equipo `Disponible`.
- `/teacher/history`: historial de sus autorizaciones (aprobadas/rechazadas) con fechas y motivos.
- `/teacher/equipments`: catálogo solo lectura (consulta disponibilidad).
**Archivos a crear/modificar:**
- `frontend/src/features/teacher/` (pages, components, hooks, api)
- `frontend/src/api/teacherApi.ts`
**Dependencias:** T-14, T-05, T-09
**Resultado esperado:** Docente solo ve solicitudes dirigidas a él; rechazo exige motivo; aprobación valida concurrencia (backend 409 si otro aprobó antes); UI actualiza sin recargar.
**Criterios de fin:**
- Docente A ve 3 solicitudes suyas; Docente B ve 2 suyas; no se cruzan.
- Rechazar sin motivo → validación cliente bloquea; con motivo → 200.
- Aprobar solicitud de equipo que otro docente acaba de aprobar → toast error "Equipo ya no disponible (409)".
- Historial muestra motivos de rechazo.
**Pruebas prácticas:**
1. 2 docentes (2 pestañas incógnito) → cada uno ve solo sus solicitudes.
2. Docente rechaza → motivo guardado visible en historial.
3. Simular carrera: Docente 1 y 2 aprueban casi a la vez → uno gana, otro 409.

---

### T-17: Pantallas del Encargado de Laboratorio
**Descripción:** Vistas `allowedRoles: ['ACT-02']` (filtradas por `user.laboratoryId`):
- `/lab-assistant/dashboard`: 3 tabs/paneles: (1) **Pendientes de Entrega** — solicitudes `Aprobada` de su lab, ordenadas por fecha; botón "Entregar" → modal con campo "Observaciones salida" (requerido) → POST `/loans/:id/deliver`. (2) **En Préstamo / Devoluciones** — préstamos `EnPrestamo` de su lab, botón "Devolver" → modal: "Observaciones retorno" + checkbox "¿Daño?" → si check, textarea "Descripción daño" requerido → POST `/loans/:id/return` (incidencia se crea atómicamente en backend). (3) **Cancelar No Reclamadas** — solicitudes `Aprobada` sin entregar, botón "Cancelar" → POST `/requests/:id/cancel-by-assistant` → libera equipo. **Sin plazos fijos (no 24h).**
- `/lab-assistant/equipments`: tabla solo lectura de equipos de su lab con estado actual.
- `/lab-assistant/history`: entregas/devoluciones realizadas por él (actor = userId).
**Archivos a crear/modificar:**
- `frontend/src/features/lab-assistant/` (pages, components, hooks, api)
- `frontend/src/api/labAssistantApi.ts`
**Dependencias:** T-14, T-05, T-10
**Resultado esperado:** Ventanilla fluida: entrega en 2 clicks, devolución con/sin daño en 3 clicks, cancelar no reclamada en 2 clicks; validaciones cliente (observaciones requeridas); feedback visual inmediato (spinner, toast, actualización tabla sin recargar).
**Criterios de fin:**
- Encargado ve solo solicitudes de su lab.
- Entrega: modal exige observaciones → POST → fila desaparece de "Pendientes" y aparece en "En Préstamo".
- Devolución sin daño: modal → POST → préstamo `Devuelto`, equipo `Disponible`, fila sale de "En Préstamo".
- Devolución con daño: modal exige descripción → POST → equipo `Dañado`, incidencia `Abierta`, préstamo `ConIncidencia`.
- Cancelar no reclamada → solicitud `CanceladaPorEncargado`, equipo `Disponible`.
**Pruebas prácticas:**
1. Flujo completo: Estudiante solicita → Docente aprueba → Encargado ve en "Pendientes" → Entrega → Devolución sin daño → todo limpio.
2. Misma flow pero devolución con daño → incidencia creada, equipo `Dañado`.
3. Encargado cancela aprobada no recogida → equipo `Disponible`.
4. Verificar que Encargado **no** ve botones de crear/editar equipos ni usuarios.

---

### T-18: Pantallas del Administrador
**Descripción:** Vistas `allowedRoles: ['ACT-01']`:
- `/admin/dashboard`: cards resumen (equipos por estado, préstamos vencidos, incidencias abiertas), tabla últimos 10 movimientos.
- `/admin/laboratories`: tabla CRUD laboratorios (crear modal, editar inline, toggle activo).
- `/admin/equipments`: tabla con filtros (lab, categoría, estado, búsqueda texto), paginación; modal crear/editar (código único, nombre, marca, modelo, categoría, lab, descripción); botón "Cambiar estado" (Disponible/EnMantenimiento/DadoDeBaja) con confirmación y motivo; **baja lógica SÍ permitida si equipo tiene historial (RN-07); bloqueada solo si tiene reserva/préstamo activo o incidencia abierta.**
- `/admin/users`: tabla usuarios (email, nombre, rol, activo), modal crear/editar (asignar rol, toggle activo), botón "Resetear contraseña" (genera temporal y muestra toast).
- `/admin/incidents`: tabla incidencias (todas), filtro estado (Abierta/Cerrada), botón "Resolver" (modal: notas resolución + nuevo estado equipo: Disponible/EnMantenimiento/DadoDeBaja).
- `/admin/history/equipment/:id` y `/admin/history/student/:id`: vista cronológica unificada (solicitud, aprobación, entrega, devolución, incidencia, cambios estado) con actor, timestamp, notas.
**Archivos a crear/modificar:**
- `frontend/src/features/admin/` (pages, components, hooks, api)
- `frontend/src/components/ui/` (DataTable, FilterBar, ConfirmModal, FormModal)
- `frontend/src/api/adminApi.ts`
**Dependencias:** T-14, T-05, T-06, T-07, T-11, T-12
**Resultado esperado:** Admin gestiona todo el catálogo, usuarios, cierra incidencias, ve historial global; UI responsiva (mobile/desktop); validaciones cliente (Zod) antes de enviar; toasts de éxito/error.
**Criterios de fin:**
- Admin crea lab → aparece en tabla y en select de equipos.
- Admin crea equipo → validación código único en cliente + servidor; aparece en catálogo.
- Admin da de baja equipo **con historial** → status `DadoDeBaja` (RN-07 correcta).
- Admin intenta dar de baja equipo **en préstamo/incidencia abierta** → toast error "Equipo en uso o con incidencia abierta".
- Admin resuelve incidencia → equipo cambia estado, incidencia cierra, toast éxito.
- Historial equipo muestra 5+ eventos cronológicos con actor/fecha/notas.
**Pruebas prácticas (2 personas):**
1. Admin crea 2 labs, 5 equipos, 1 usuario por rol → todo visible.
2. Admin da de baja equipo con préstamos previos → `DadoDeBaja` (correcto).
3. Admin intenta baja de equipo en préstamo → error visible.
4. Admin resuelve incidencia dañada → equipo `Disponible`, incidencia `Cerrada`.
5. Ver historial de ese equipo → muestra toda la cadena.

---

## FASE 4 — Integración y Entrega

### T-19: Integración final frontend-backend (debe depender de T-05 hasta T-18, incluyendo tanto el servidor como todas las pantallas)
**Descripción:** Conectar el frontend real contra el backend real (sin mocks), ajustar cualquier desajuste menor en el contrato, verificar que todos los flujos funcionan extremo a extremo en entorno de desarrollo (`npm run dev` en ambas carpetas).
**Archivos a crear/modificar:** Ninguno (solo ajustes de configuración/integración)
**Dependencias:** T-05, T-06, T-07, T-08, T-09, T-10, T-11, T-12, T-13, T-14, T-15, T-16, T-17, T-18
**Resultado esperado:** Frontend consume API real; login 4 roles funciona; todos los flujos críticos operan sin errores 500; consola limpia.
**Criterios de fin:**
- `docker-compose up -d` (solo BD) + `npm run dev` en backend y frontend → todo conectado.
- Login 4 usuarios seed → cada dashboard cargado con datos reales.
- Flujo completo: Estudiante solicita → Docente aprueba → Encargado entrega → Encargado devuelve ±daño → Admin cierra incidencia → Estudiante desbloqueado.
- No errores 500 en consola backend ni frontend.
**Pruebas prácticas:**
1. Levantar stack completo en dev → probar los 4 logins.
2. Ejecutar flujo crítico completo (ver T-20).
3. Verificar que no hay peticiones fallidas en red (pestaña Network).

---

### T-20: Pruebas prácticas (navegador, Postman/curl) y script sencillo en Node de dos aprobaciones simultáneas (sin Jest, Supertest ni pruebas de carga)
**Descripción:** Ejecutar el checklist de validación funcional completo con 2 personas, 2 navegadores/pestañas incógnito:
1. **Estudiante** → Catálogo → Solicita EQ-001 (docente D1, fecha mañana, motivo) → `Pendiente`.
2. **Docente D1** → Dashboard → Ve solicitud → **Autoriza** → `Aprobada`, equipo `Reservado`.
3. **Encargado** → Dashboard → "Pendientes de Entrega" → **Entrega** (obs) → `EnPrestamo`, equipo `EnPrestamo`.
4. **Estudiante** → Dashboard → Ve préstamo `EnPrestamo` con fecha compromiso.
5. **Encargado** → **Devolución sin daño** (obs) → `Devuelto`, equipo `Disponible`.
6. **Estudiante** → Dashboard → Préstamo `Devuelto`, historial actualizado.
7. **Repetir flujo pero devolución CON daño** → Encargado marca daño → Equipo `Dañado`, Incidencia `Abierta` → Estudiante **Bloqueado**.
8. **Administrador** → Incidencias → **Resuelve** (notas, estado `Disponible`) → Incidencia `Cerrada`, Equipo `Disponible` → Estudiante **Desbloqueado**.
9. **Concurrencia:** 2 Docentes (pestañas incógnito) → Aprobar solicitudes distintas mismo equipo al unísono → Una 200, otra 409 (toast visible).
10. **RBAC cruzado:** Cada rol intenta acceder a URLs ajenas → 403 / redirect.
11. **Baja lógica:** Admin da de baja equipo **con historial** → OK (`DadoDeBaja`); Admin intenta dar de baja equipo **con préstamo activo/incidencia abierta** → error.
**Script extra:** `backend/tests/concurrency-demo.js` — script Node sencillo que dispara dos `POST /approve` simultáneos contra el mismo equipo para demostrar el control de concurrencia (se ejecuta manualmente: `node backend/tests/concurrency-demo.js`).
**Archivos a crear/modificar:** `backend/tests/concurrency-demo.js`
**Dependencias:** T-19
**Resultado esperado:** Checklist 1-11 completado sin errores; script de concurrencia muestra "1 aprobado, 1 rechazado 409"; todos los toasts/notificaciones claros; UI actualiza en tiempo real.
**Criterios de fin:** Checklist 1-11 todos ✅; script `node backend/tests/concurrency-demo.js` reporta "1 aprobado, 1 rechazado 409"; capturas de pantalla de cada paso clave.
**Pruebas prácticas:** 
- Dos personas ejecutan el checklist paso a paso, anotando resultado.
- Verificar en BD post-pruebas: integridad referencial, historial inmutable, estados correctos.
- Ejecutar script de concurrencia y verificar output.

---

### T-21: Empaquetado final con Docker Compose y documentación final (`README.md`)
**Descripción:** 
- `backend/Dockerfile`: multi-stage (builder → runtime), `npm ci`, `prisma generate`, `npm run build`, copia `dist/` y `prisma/` a runtime, `CMD ["node", "dist/main.js"]`.
- `frontend/Dockerfile`: multi-stage (builder → nginx static), `npm ci`, `npm run build`, copia `dist/` a `nginx:alpine` con `nginx.conf` (SPA fallback `try_files $uri /index.html`).
- `docker-compose.yml` (versión final prod): servicios `db`, `backend`, `frontend` (nginx en puerto 80), `networks`, `volumes` para `db-data`; `backend` y `frontend` con `depends_on: db:condition: service_healthy`; `healthcheck` en `db` (`pg_isready`), en `backend` (`curl -f http://localhost:3000/health`), en `frontend` (`curl -f http://localhost/health`).
- `.env.production` (raíz) con `JWT_SECRET` fuerte, `DATABASE_URL` interna, `NODE_ENV=production`.
- `README.md` final: arquitectura, stack, credenciales de prueba, comandos Docker, cómo correr tests, estructura de carpetas, contrato de API. Verificar que **nada del alcance excluido (Sección 5.2 ANALISIS_PROBLEMA.md)** se implementó.
**Archivos a crear/modificar:**
- `backend/Dockerfile`, `backend/.dockerignore`
- `frontend/Dockerfile`, `frontend/.dockerignore`, `frontend/nginx.conf`
- `docker-compose.yml` (versión final prod)
- `.env.production`, `.env.example` (actualizados)
- `README.md` (raíz, versión final)
**Dependencias:** T-13 (backend health endpoint), T-14 (frontend build), T-20 (validación funcional completa)
**Resultado esperado:** `docker-compose --env-file .env.production up --build -d` levanta los 3 contenedores healthy; frontend accesible en `http://localhost`; backend API en `http://localhost:3000` (interno) o proxied; login 4 usuarios seed funciona.
**Criterios de fin:**
- `docker-compose --env-file .env.production up --build -d` → 3 contenedores `Up (healthy)` en < 3 min.
- `curl http://localhost/health` (frontend nginx) → 200.
- `curl http://localhost/api/auth/login` → funciona.
- Logs backend: "Prisma migrate deploy done", "Server listening".
- `docker-compose down && docker-compose up -d` → datos seed persisten (volumen `db-data`).
- `README.md` permite a un tercero levantar el proyecto con `docker-compose up -d` y probar con las 4 credenciales.
- Buscar en código: `nodemailer`, `pdfkit`, `multer`, `kubernetes` → 0 resultados.
**Pruebas prácticas:**
1. `docker-compose down -v && docker-compose --env-file .env.production up --build -d` → todo verde.
2. Abrir `http://localhost` en navegador → login funciona con 4 usuarios seed.
3. Tercero (simulado) sigue README → levanta Docker → login 4 roles → fluye.

---

## División de Trabajo en Paralelo (2 Integrantes)

Para que el equipo de 2 personas no se bloquee, se acuerda lo siguiente:

### Desarrollador A — Backend (Dueño de la API)
**Responsable de:** FASE 1 completa + FASE 2 completa (T-01 a T-13).
- Levanta el entorno, BD, esquema, seed, Docker.
- Implementa las 3 capas del servidor: middlewares (auth/RBAC/Zod), repositorios/transacciones, servicios (usuarios, catálogo, reglas, préstamos, incidencias, dashboards), manejo de errores.
- **Entregable clave para el Desarrollador B:** Contrato de API fijado al terminar **T-05** (rutas, métodos, códigos de respuesta, formato JSON de request/response, códigos de error, matriz de permisos por endpoint). A partir de ahí, el contrato **no cambia** salvo acuerdo explícito por escrito.
- Corre pruebas prácticas de backend (T-20 parte backend) y valida concurrencia/reglas.
- Prepara `Dockerfile` backend y health endpoint.

### Desarrollador B — Frontend (Dueño de la UI)
**Responsable de:** FASE 3 completa (T-14 a T-18) + apoyo en FASE 4.
- Espera a que el Desarrollador A fije el contrato en **T-05** (login + estructura base de rutas + códigos de error + matriz de permisos). Puede empezar T-14 (setup React, Axios, AuthContext, Router) en paralelo desde T-01.
- Construye pantallas por rol consumiendo la API ya definida. Usa mocks temporales (MSW o JSON estáticos) si el backend no está listo en algún endpoint, y switchea a real cuando esté.
- Valida UI con los 4 usuarios seed; reporta inconsistencias de contrato al Desarrollador A.
- Prepara `Dockerfile` frontend + nginx.

### Puntos de Sincronización Obligatorios
1. **Fin de T-05:** Contrato de API base fijado (login, estructura de errores, headers, matriz de permisos). Documentado en `README.md` o `docs/API_CONTRACT.md`.
2. **Fin de T-10:** Endpoints de flujo completo (solicitud → aprobación → entrega → devolución) funcionando. Desarrollador B puede integrar pantallas reales.
3. **Fin de T-13:** Backend completo y probado. Desarrollador B hace pruebas integradas reales.
4. **FASE 4:** Ambos juntos en T-19 (integración), T-20 (E2E manual), T-21 (Docker compose final, README).

---

## Diagrama de Dependencias (Corregido para Mermaid — sin rangos)

```mermaid
graph TD
    T01 --> T02 --> T03
    T03 --> T04
    T04 --> T05
    T04 --> T06
    T05 --> T06
    T05 --> T07
    T05 --> T08
    T05 --> T09
    T05 --> T10
    T05 --> T11
    T05 --> T12
    T05 --> T13
    T05 --> T14
    T06 --> T08
    T06 --> T09
    T06 --> T10
    T06 --> T12
    T06 --> T18
    T07 --> T18
    T08 --> T09
    T09 --> T10
    T10 --> T11
    T11 --> T12
    T08 --> T15
    T09 --> T16
    T10 --> T17
    T11 --> T18
    T12 --> T15
    T12 --> T18
    T13 --> T19
    T14 --> T15
    T14 --> T16
    T14 --> T17
    T14 --> T18
    T15 --> T19
    T16 --> T19
    T17 --> T19
    T18 --> T19
    T19 --> T20
    T20 --> T21
```

---

## Tabla de Esfuerzo Estimado (Horas por Tarea — Suma Exacta al Final)

| Fase | Tarea | Descripción Corta | Horas Estimadas |
|------|-------|-------------------|-----------------|
| **F1** | T-01 | Estructura proyecto + Docker Compose base | 4 |
| **F1** | T-02 | Modelo Prisma + migración + índice parcial en SQL | 6 |
| **F1** | T-03 | Seed idempotente (4 usuarios, labs, equipos) | 3 |
| **F2** | T-04 | Login JWT + Bcrypt + middlewares orden obligatorio | 6 |
| **F2** | T-05 | Fijación contratos API en README/docs | 3 |
| **F2** | T-06 | CRUD equipos + baja lógica RN-07 (Zod 400, BD 409) | 8 |
| **F2** | T-07 | Gestión usuarios (RF-02) y laboratorios (RF-03) | 6 |
| **F2** | T-08 | Rutas Estudiante: crear solicitud + cancelar (RN-01) | 6 |
| **F2** | T-09 | Rutas Docente: aprobar (transacción + lock) + rechazar | 8 |
| **F2** | T-10 | Rutas Encargado: entrega, devolución ±daño, cancelar no reclamada | 8 |
| **F2** | T-11 | Consulta y cierre incidencias por Admin | 4 |
| **F2** | T-12 | Dashboards/historial por rol + RulesEngine (RN-08, ACT-SYS) | 8 |
| **F2** | T-13 | Manejo global errores (RNF-04) | 4 |
| **F3** | T-14 | Login, Axios, AuthContext, Router, protección por rol | 6 |
| **F3** | T-15 | Pantallas Estudiante | 8 |
| **F3** | T-16 | Pantallas Docente | 6 |
| **F3** | T-17 | Pantallas Encargado | 8 |
| **F3** | T-18 | Pantallas Administrador | 8 |
| **F4** | T-19 | Integración final frontend-backend | 4 |
| **F4** | T-20 | Pruebas prácticas + script concurrencia | 6 |
| **F4** | T-21 | Docker Compose final + README final | 4 |
|      | **TOTAL** | **21 tareas** | **124 horas** |

> **Nota:** Estimación conservadora para perfil académico; incluye tiempo de aprendizaje de stack, debugging, y pruebas manuales coordinadas. Paralelización backend (Dev A: T-01 a T-13) / frontend (Dev B: T-14 a T-18 inicia tras T-05) reduce calendario a ~10-12 días naturales.

---

## Estado del Plan

- **Versión:** 1.0 (reescrita completa desde cero, UTF-8 limpio)
- **Fecha:** 2026-12-07
- **Ubicación:** `docs/PLAN_DESARROLLO.md` (única copia)
- **Próximo paso:** Revisión y aprobación por el equipo → inicio de **T-01**.

---

**Fin del documento.**