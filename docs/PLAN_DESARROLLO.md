# Plan de Desarrollo Detallado — LabControl

**Proyecto:** LabControl — Sistema Web de Gestión de Inventario y Préstamo de Equipos en Laboratorios Universitarios  
**Equipo:** 2 desarrolladores  
**Arquitectura:** Cliente-Servidor organizada por capas (Backend: Express + TypeScript en 3 capas: Controlador, Servicio, Repositorio; Frontend: React + Vite + TypeScript)  
**Stack:** Node.js/Express/TypeScript/Zod, PostgreSQL, Prisma ORM, React/Vite/TypeScript/Tailwind, JWT+Bcrypt, Docker Compose  
**Documentos base:** `ANALISIS_PROBLEMA.md`, `matriz_actores.md`, `PROPUESTA_ARQUITECTURA.md`, `PROPUESTA_STACK.md`

---

## Convenciones del Plan

- **Identificador:** T-XX (secuencial de T-01 a T-21)
- **Fases:** F1 (Entorno y BD), F2 (Servidor en 3 capas), F3 (Pantallas Web), F4 (Integración y Entrega)
- **Dependencias:** Referencian IDs exactos de tareas previas
- **Pruebas:** Demostrables por 2 personas sin herramientas extra (navegador, Postman/curl, Docker, logs)

---

## FASE 1 — Preparación Inicial del Entorno y la Base de Datos

### T-01: Estructura del proyecto y Docker Compose base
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

### T-02: Modelo Prisma y migración inicial
**Descripción:** Definir los modelos de Prisma (Usuario, Equipo, Laboratorio, Solicitud, Préstamo, Incidencia) y generar la migración inicial. El archivo `schema.prisma` no permite escribir directamente la condición del índice único parcial (solo un equipo disponible puede tener una solicitud aprobada/reservada a la vez), por lo que esa restricción se agrega editando el archivo SQL que genera la migración. El índice parcial se revisa en la tabla de solicitudes/préstamos (no en la tabla de equipos).
**Archivos a crear/modificar:**
- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/XXXX_migration.sql` (edición manual del índice parcial)
**Dependencias:** T-01
**Resultado esperado:** Esquema Prisma compilable; `npx prisma migrate dev` crea las tablas sin errores; índice parcial activo en la tabla de solicitudes/préstamos.
**Criterios de fin:** Tablas creadas en PostgreSQL; restricción de unicidad parcial funcionando en tabla de solicitudes.
**Pruebas prácticas:** 
1. `npx prisma migrate dev` aplica la migración sin errores.
2. Consultar `information_schema` o `\d` en psql y verificar el índice parcial en la tabla de solicitudes.

### T-03: Seed idempotente
**Descripción:** Script de seed que pobla usuarios de ejemplo (4 usuarios, uno por rol), laboratorios y equipos. Debe ejecutarse de forma idempotente: si los registros ya existen al reiniciar Docker, no debe marcar error ni duplicar usuarios ni equipos (usando `upsert` o consultando existencia previa).
**Archivos a crear/modificar:**
- `backend/prisma/seed.ts`
**Dependencias:** T-02
**Resultado esperado:** `npx prisma db seed` ejecuta sin errores y puede repetirse sin duplicar registros.
**Criterios de fin:** Seed ejecutable múltiples veces sin errores de duplicidad.
**Pruebas prácticas:** 
1. Ejecutar seed dos veces consecutivas; verificar que no hay usuarios ni equipos duplicados en la BD.

---

## FASE 2 — Servidor en 3 Capas (Controlador, Servicio, Repositorio)

### T-04: Login con JWT y Bcrypt + filtros en orden obligatorio
**Descripción:** Implementar inicio de sesión con hash de contraseña (bcrypt) y emisión de JWT. No existe `/auth/register`: las cuentas solo las crea el Administrador (RF-02). En cada ruta protegida el servidor comprueba en base de datos que la cuenta siga activa y conserve su rol, respetando estrictamente el orden: 1. Sesión válida y cuenta activa en BD, 2. Permiso del rol requerido, 3. Validaciones de datos con Zod. Todas las contraseñas se almacenan con hash criptográfico unidireccional.
**Archivos a crear/modificar:**
- `backend/src/auth/` (controlador, servicio, repositorio, middleware)
- `backend/src/middleware/rbac.ts`
**Dependencias:** T-01, T-02, T-03
**Resultado esperado:** Endpoint `/auth/login` funciona; rutas protegidas rechazan con `401` si la sesión no es válida o la cuenta está inactiva, y con `403` si el rol no tiene permiso.
**Criterios de fin:** Login devuelve token válido; middleware valida sesión → cuenta activa → rol → datos en ese orden.
**Pruebas prácticas:** 
1. Postman/curl: login con credenciales válidas devuelve `200` y token.
2. Postman/curl: estudiante intentando ruta de administrador devuelve `403`.
3. Postman/curl: token de cuenta suspendida devuelve `401`.

### T-05: Fijación de contratos de API
**Descripción:** Tarea corta al inicio de la Fase 2 para dejar fijas las rutas, códigos HTTP y formatos de respuesta entre los dos integrantes antes de desarrollar pantallas. Se documentan endpoints, cuerpos de solicitud/respuesta y códigos de error en `README.md`.
**Archivos a crear/modificar:**
- `README.md` (sección de contratos API)
**Dependencias:** T-04
**Resultado esperado:** Ambos integrantes conocen los contratos API y pueden trabajar en paralelo sin bloqueos.
**Criterios de fin:** Contratos de respuesta fijados y documentados.
**Pruebas prácticas:** 
1. Revisar `README.md` y confirmar que lista todos los endpoints con sus códigos HTTP y formatos.

### T-06: CRUD de equipos y baja lógica (RN-07)
**Descripción:** Endpoints para que el Administrador cree, edite, consulte y cambie estado de equipos, organizados en tres capas (controlador, servicio, repositorio). La baja lógica (`Dado de Baja`) existe precisamente para retirar equipos que ya tienen historial sin borrarlos de la base de datos. No se puede dar de baja un equipo que tenga una reserva o préstamo activo en ese momento, o una incidencia abierta. Un equipo con historial pero sin préstamo/reserva/incidencia activa sí puede pasarse a `Dado de Baja`. Zod valida el formato de los datos (400) y la base de datos detecta códigos de equipo duplicados (409).
**Archivos a crear/modificar:**
- `backend/src/items/` (controlador, servicio, repositorio, rutas, validación Zod)
**Dependencias:** T-02, T-04
**Resultado esperado:** Administrador puede dar de alta/editar equipos y pasarlos a `Dado de Baja` con motivo; intentos de baja con préstamo/reserva/incidencia activa devuelven error controlado; duplicados devuelven 409 desde BD.
**Criterios de fin:** RN-07 aplicada correctamente; equipos con historial se conservan (no borrado físico); Zod valida formato y BD valida unicidad (409).
**Pruebas prácticas:** 
1. Postman: crear equipo, darle de baja (`200`).
2. Postman: crear préstamo activo sobre ese equipo, intentar darlo de baja → debe rechazar (`400`/`409`).
3. Postman: enviar código de equipo ya existente → `409` (BD).

### T-07: Gestión de usuarios y laboratorios
**Descripción:** Endpoints para que el Administrador gestione cuentas de usuario (RF-02: alta, asignación/cambio de rol, activación/suspensión, restablecimiento de contraseña) y el catálogo básico de laboratorios (RF-03: crear, editar, activar/desactivar). Organizados en tres capas (controlador, servicio, repositorio).
**Archivos a crear/modificar:**
- `backend/src/users/` (controlador, servicio, repositorio, rutas)
- `backend/src/labs/` (controlador, servicio, repositorio, rutas)
**Dependencias:** T-02, T-04
**Resultado esperado:** Administrador puede crear/editar usuarios y laboratorios; cambios de rol y suspensión se reflejan en el middleware de autenticación.
**Criterios de fin:** RF-02 y RF-03 implementados en servidor con tres capas.
**Pruebas prácticas:** 
1. Postman: crear usuario con rol Estudiante (`201`).
2. Postman: suspender usuario → su token deja de ser válido (`401`).
3. Postman: crear laboratorio (`201`).

### T-08: Rutas del Estudiante (solicitudes de préstamo y cancelación)
**Descripción:** Endpoints para que el Estudiante cree una solicitud de préstamo para un equipo disponible (RF-06: especificando equipo, motivo académico y fecha compromiso de devolución) y cancele su propia solicitud (RF-07) mientras esté en estado `Pendiente` o `Aprobada` antes de la entrega física, liberando el equipo en caso de haber sido aprobado. Se valida automáticamente que el estudiante no tenga préstamos vencidos ni incidencias abiertas (RN-01) antes de crear la solicitud. Organizado en tres capas (controlador, servicio, repositorio).
**Archivos a crear/modificar:**
- `backend/src/requests/` (rutas de estudiante, servicio, repositorio, validación Zod)
**Dependencias:** T-02, T-04
**Resultado esperado:** Estudiante puede crear y cancelar solicitudes propias; el sistema bloquea la creación si tiene adeudos o daños sin resolver.
**Criterios de fin:** RF-06, RF-07, RN-01 implementados en servidor con tres capas.
**Pruebas prácticas:** 
1. Postman (estudiante): crear solicitud para equipo disponible (`201`).
2. Postman (estudiante con préstamo vencido): intentar crear solicitud → bloqueado (`400`/`409`).
3. Postman (estudiante): cancelar solicitud propia pendiente (`200`).

### T-09: Rutas del Docente (aprobación y rechazo con concurrencia)
**Descripción:** Endpoints para que el Docente autorice o rechace solicitudes dirigidas a él (RF-08: motivo obligatorio en texto al rechazar). La autorización se ejecuta dentro de una transacción atómica con bloqueo de fila explícito sobre el registro del equipo (sin nivel de aislamiento `Serializable`, que provocaría conflictos innecesarios y obligaría a reintentos). Con el aislamiento normal de PostgreSQL, el bloqueo de fila explícito y el índice único parcial son suficientes para evitar dobles aprobaciones. Organizado en tres capas.
**Archivos a crear/modificar:**
- `backend/src/requests/` (rutas de docente, servicio, repositorio)
**Dependencias:** T-04, T-06
**Resultado esperado:** Solicitud pasa a `Pendiente`; docente autoriza y equipo pasa a `Reservado`; intento concurrente de segunda aprobación sobre el mismo equipo es rechazado.
**Criterios de fin:** RF-08, RNF-02 verificados: solo una aprobación procede por equipo.
**Pruebas prácticas:** 
1. Postman (docente): autorizar solicitud pendiente (`200`), equipo pasa a `Reservado`.
2. Script Node: dos aprobaciones simultáneas sobre el mismo equipo → una aceptada, la otra rechazada sin duplicar asignación.

### T-10: Rutas del Encargado (entrega, devolución, daños y cancelación de no recogidos)
**Descripción:** Endpoints para que el Encargado registre la entrega física de solicitud aprobada (RF-09: equipo pasa a `En Préstamo`), registre la devolución física completa con observaciones (RF-10), y reporte daño durante la devolución (RF-12, RN-06: cambiando automáticamente el equipo a `Dañado` y creando una incidencia abierta vinculada al préstamo y al estudiante dentro de la misma operación, sin ruta separada `POST /incidents/:loanId`). Asimismo, permite cancelar solicitudes aprobadas no recogidas liberando el equipo a `Disponible` (sin plazos inventados). Organizado en tres capas.
**Archivos a crear/modificar:**
- `backend/src/loans/` (controlador, servicio, repositorio, rutas de entrega/devolución/daño)
- `backend/src/requests/` (cancelación de aprobadas no recogidas)
**Dependencias:** T-04, T-06, T-09
**Resultado esperado:** Encargado entrega, devuelve (con o sin daño), y cancela aprobadas no recogidas; daños solo surgen de devolución en la misma transacción.
**Criterios de fin:** RF-09, RF-10, RF-12, RN-06 implementados en servidor con tres capas.
**Pruebas prácticas:** 
1. Postman (encargado): entregar solicitud aprobada (`200`), equipo pasa a `En Préstamo`.
2. Postman (encargado): devolver equipo con daño → equipo pasa a `Dañado`, incidencia creada (`200`).
3. Postman (encargado): devolver equipo sin daño → equipo vuelve a `Disponible` (`200`).
4. Postman (encargado): cancelar solicitud aprobada no recogida → equipo vuelve a `Disponible` (`200`).

### T-11: Consulta y cierre administrativo de incidencias
**Descripción:** Endpoints para que el Administrador consulte todas las incidencias de daño, registre el cierre o resolución administrativa en texto (RF-14) y actualice el estado del equipo correspondiente (ej. a `Disponible`, `En Mantenimiento` o `Dado de Baja`), levantando el bloqueo asociado al estudiante. Organizado en tres capas (controlador, servicio, repositorio).
**Archivos a crear/modificar:**
- `backend/src/incidents/` (controlador, servicio, repositorio, rutas)
**Dependencias:** T-02, T-04, T-10
**Resultado esperado:** Administrador puede listar incidencias, cerrarlas con motivo y cambiar estado del equipo levantando bloqueos.
**Criterios de fin:** RF-14 implementado en servidor con tres capas.
**Pruebas prácticas:** 
1. Postman (administrador): listar incidencias abiertas (`200`).
2. Postman (administrador): cerrar incidencia y cambiar equipo a `Disponible` (`200`).

### T-12: Consultas de historial por rol, cálculo de vencidos y bloqueo automático
**Descripción:** Endpoints para consultar el historial y resumen según el rol (RF-15: Estudiante propio, Docente autorizaciones, Encargado su laboratorio, Administrador global transversal). Incluye el cálculo dinámico de préstamos `Vencido` al consultar (RN-08: fecha compromiso vs fecha actual) y la evaluación del bloqueo automático del estudiante (ACT-SYS, RN-01: sin bandera editable ni permiso manual). Organizado en tres capas (controlador, servicio, repositorio).
**Archivos a crear/modificar:**
- `backend/src/history/` (controlador, servicio, repositorio, rutas)
- `backend/src/loans/` (cálculo dinámico de vencidos)
**Dependencias:** T-02, T-04, T-06, T-09, T-10, T-11
**Resultado esperado:** Cada rol consulta su historial correspondiente; vencimiento calculado dinámicamente; bloqueo automático aplicado sin intervención manual.
**Criterios de fin:** RF-15, RN-01, RN-08 implementados en servidor con tres capas.
**Pruebas prácticas:** 
1. Postman (estudiante): consultar historial propio (`200`).
2. Postman (administrador): consultar historial global (`200`).
3. Postman: préstamo con fecha compromiso pasada aparece como `Vencido` en consulta.

### T-13: Manejo global de errores controlados (RNF-04)
**Descripción:** Middleware global de manejo de errores en Express que captura errores no controlados y devuelve respuestas con código HTTP y mensaje controlado, sin caídas del servidor ni errores `500` no manejados.
**Archivos a crear/modificar:**
- `backend/src/middleware/errorHandler.ts`
**Dependencias:** T-04
**Resultado esperado:** El servidor nunca devuelve `500` no controlado; todos los errores devuelven código y mensaje controlado.
**Criterios de fin:** RNF-04 verificado mediante pruebas con rutas inexistentes y datos inválidos.
**Pruebas prácticas:** 
1. Postman: ruta inexistente devuelve `404`.
2. Postman: datos inválidos devuelven `400`/`422` con mensaje controlado.

---

## FASE 3 — Pantallas Web (Axios y Hooks Básicos de React, sin React Query)

### T-14: Pantalla de login, Axios con token y protección de rutas por rol
**Descripción:** Primera tarea del frontend: pantalla de inicio de sesión (`/login`), configuración del cliente Axios con el token de sesión (con cierre automático de sesión si el token caduca o el servidor devuelve `401`), y protección de rutas según el rol del usuario autenticado. Se utilizan peticiones directas con Axios y hooks básicos de React (sin React Query / TanStack Query).
**Archivos a crear/modificar:**
- `frontend/src/pages/login/`
- `frontend/src/services/api.ts` (cliente Axios con interceptores de token y manejo de `401`)
- `frontend/src/context/AuthContext.tsx`
**Dependencias:** T-04
**Resultado esperado:** Usuario hace login, el token se envía en cada petición, y si expira (`401`) la sesión se cierra automáticamente redirigiendo al login.
**Criterios de fin:** Pantalla de login funcional; Axios configurado con token y manejo de `401`; protección de rutas por rol activa.
**Pruebas prácticas:** 
1. Navegador: login con credenciales válidas → redirige según rol.
2. Navegador: acceder a ruta protegida sin token → redirige a `/login`.
3. Navegador: token caducado o `401` → cierre automático de sesión.

### T-15: Pantallas del Estudiante
**Descripción:** Vistas web para que el Estudiante consulte el catálogo de equipos en tiempo real, cree solicitudes de préstamo, cancele solicitudes propias no entregadas y consulte su estado e historial personal. Peticiones directas con Axios y hooks básicos de React.
**Archivos a crear/modificar:**
- `frontend/src/pages/student/`
**Dependencias:** T-14, T-06
**Resultado esperado:** Estudiante puede navegar catálogo, crear solicitud, cancelar propia y ver su historial en la interfaz web.
**Criterios de fin:** RF-06, RF-07, RF-15 (vista estudiante) implementados en frontend.
**Pruebas prácticas:** 
1. Navegador: crear solicitud desde el catálogo → confirmación en pantalla.
2. Navegador: cancelar solicitud propia pendiente → equipo liberado.

### T-16: Pantallas del Docente
**Descripción:** Vistas web para que el Docente consulte solicitudes dirigidas a él, las autorice o rechace (con motivo obligatorio al rechazar), y consulte el catálogo e historial de sus autorizaciones. Peticiones directas con Axios y hooks básicos de React.
**Archivos a crear/modificar:**
- `frontend/src/pages/teacher/`
**Dependencias:** T-14, T-09
**Resultado esperado:** Docente puede listar solicitudes pendientes, autorizar/rechazar y ver su historial en la interfaz web.
**Criterios de fin:** RF-08, RF-15 (vista docente) implementados en frontend.
**Pruebas prácticas:** 
1. Navegador: autorizar solicitud pendiente → equipo reservado.
2. Navegador: rechazar solicitud con motivo → solicitud rechazada.

### T-17: Pantallas del Encargado de Laboratorio
**Descripción:** Vistas web para que el Encargado consulte solicitudes aprobadas pendientes de entrega, registre entregas físicas, registre devoluciones (reportando daños o no) y cancele solicitudes aprobadas no recogidas. Peticiones directas con Axios y hooks básicos de React.
**Archivos a crear/modificar:**
- `frontend/src/pages/attendant/`
**Dependencias:** T-14, T-10
**Resultado esperado:** Encargado puede gestionar entregas, devoluciones y cancelaciones de no recogidos en la interfaz web.
**Criterios de fin:** RF-09, RF-10, RF-12, cancelación de aprobadas por Encargado implementados en frontend.
**Pruebas prácticas:** 
1. Navegador: entregar solicitud aprobada → equipo en préstamo.
2. Navegador: devolver equipo con daño → equipo dañado, incidencia creada.
3. Navegador: cancelar solicitud aprobada no recogida → equipo disponible.

### T-18: Pantallas del Administrador
**Descripción:** Vistas web para que el Administrador gestione cuentas de usuario, catálogo de equipos individuales (alta, edición, baja lógica con motivo), laboratorios, y resuelva/cierre incidencias de daño. Consulta historial global transversal. Peticiones directas con Axios y hooks básicos de React.
**Archivos a crear/modificar:**
- `frontend/src/pages/admin/`
**Dependencias:** T-14, T-05, T-07, T-08, T-11, T-12
**Resultado esperado:** Administrador puede gestionar usuarios, equipos (incluida baja lógica), laboratorios y cerrar incidencias en la interfaz web.
**Criterios de fin:** RF-02, RF-03, RF-04, RF-14, RF-15 (vista administrador) implementados en frontend.
**Pruebas prácticas:** 
1. Navegador: dar de baja un equipo con historial → se conserva, no se borra.
2. Navegador: cerrar una incidencia de daño → se registra resolución.

---

## FASE 4 — Integración y Entrega

### T-19: Integración final frontend-backend
**Descripción:** Conectar el frontend con el backend utilizando los contratos de API fijados en T-05. Integrar todas las pantallas con los endpoints reales y verificar que los flujos de punta a extremo (desde la solicitud estudiantil hasta la devolución y cierre administrativo) funcionan correctamente.
**Archivos a crear/modificar:**
- `frontend/src/services/api.ts` (ajuste final de URLs y cliente)
- `frontend/src/pages/` (verificación de integración de flujos)
**Dependencias:** T-05, T-14, T-15, T-16, T-17, T-18
**Resultado esperado:** Frontend y backend se comunican correctamente; todas las pantallas consumen endpoints reales sin mocks.
**Criterios de fin:** Integración completa de extremo a extremo verificada.
**Pruebas prácticas:** 
1. Navegador: flujo completo estudiante (solicitar → aprobar → entregar → devolver) funciona de extremo a extremo.
2. Navegador: flujo completo encargado (entregar → devolver con daño) funciona de extremo a extremo.

### T-20: Pruebas prácticas y script de concurrencia
**Descripción:** Ejecutar pruebas prácticas con navegador y Postman/curl sobre todas las rutas y flujos de usuario. Incluye un script sencillo en Node que dispare dos aprobaciones simultáneas sobre el mismo equipo para demostrar el control de concurrencia (solo una procede). No se usa Jest, Supertest ni pruebas de carga de 100 peticiones.
**Archivos a crear/modificar:**
- `scripts/concurrency-test.js` (script Node de dos aprobaciones simultáneas)
**Dependencias:** T-19
**Resultado esperado:** Todas las rutas responden correctamente; el script de concurrencia demuestra que solo una aprobación pasa y la otra es rechazada limpiamente.
**Criterios de fin:** RNF-01 a RNF-06 verificados mediante pruebas prácticas; control de concurrencia demostrado.
**Pruebas prácticas:** 
1. Navegador + Postman/curl: todas las rutas probadas con casos válidos, inválidos (`400`/`422`), no autorizados (`401`/`403`) e inexistentes (`404`).
2. Node: ejecutar `scripts/concurrency-test.js` → una aprobación `200`, la otra `409`/`400`.

### T-21: Empaquetado final y documentación
**Descripción:** Empaquetar la aplicación para entrega (Docker Compose listo, variables de entorno documentadas, `README.md` con comandos de arranque, contratos API y guía de pruebas). Incluye la verificación de todo el servidor y todas las pantallas antes del empaquetado final.
**Archivos a crear/modificar:**
- `docker-compose.yml` (versión final)
- `README.md` (documentación completa de arranque y pruebas)
**Dependencias:** T-01, T-02, T-03, T-04, T-05, T-06, T-07, T-08, T-09, T-10, T-11, T-12, T-13, T-14, T-15, T-16, T-17, T-18, T-19, T-20
**Resultado esperado:** `docker-compose up -d` levanta todo el sistema; README documenta cómo ejecutar y probar.
**Criterios de fin:** Sistema desplegable y demostrable por dos personas.
**Pruebas prácticas:** 
1. `docker-compose up -d` desde cero levanta backend, frontend y base de datos.
2. Flujo completo de extremo a extremo funciona en el entorno empaquetado.

---

## División de Trabajo en Paralelo (2 Integrantes)

Para evitar bloqueos entre los dos desarrolladores, se fijan los contratos de API (rutas, códigos HTTP y formatos de respuesta) en **T-05** antes de que el frontend desarrolle las pantallas. A partir de ese momento, ambos trabajan en paralelo en dos ramas independientes:

| Momento | Integrante A (Backend) | Integrante B (Frontend) |
|---------|------------------------|-------------------------|
| **Inicio (T-01 a T-05)** | Desarrolla modelo de datos, migración, seed, autenticación JWT/RBAC y fija contratos de API (T-01 a T-05). | Puede avanzar en maquetado estático de pantallas con datos mock, pero no consumirá endpoints reales aún. |
| **Fijación de contratos (T-05)** | Ambos acuerdan endpoints, cuerpos de solicitud/respuesta y códigos HTTP. Se documentan en `README.md`. | Mismo acuerdo; a partir de aquí consume endpoints reales con Axios. |
| **Paralelo (T-06 a T-18)** | Desarrolla el servidor en 3 capas (T-06 a T-13): equipos, usuarios, laboratorios, solicitudes, docente, encargado, incidencias, historial, vencidos, manejo de errores y Zod. | Desarrolla las pantallas web por rol (T-14 a T-18): login, estudiante, docente, encargado y administrador, consumiendo la API fijada. |
| **Integración y entrega (T-19 a T-21)** | Realiza la integración final de los flujos, ejecuta el script de concurrencia y apoya en las pruebas. | Realiza la integración final, ejecuta pruebas en navegador y apoya en el empaquetado final. |

**Regla clave:** ninguna pantalla se conecta contra endpoints reales hasta que T-05 haya fijado los contratos. Antes de T-05, el frontend puede usar mocks locales.

---

## Diagrama de Dependencias (Dos Ramas Paralelas)

```
T-01 → T-02 → T-03 → T-04 → T-05
                                  ├─→ T-06 → T-07 → T-08 → T-09 → T-10 → T-11 → T-12 → T-13 ─┐
                                  ├─→ T-14 → T-15 → T-16 → T-17 → T-18 ───────────────────┤
                                  └──────────────────────────────────────────→ T-19 → T-20 → T-21
```

*Nota: se listan las dependencias tarea por tarea para total claridad y evitar rangos que rompan la representación visual.*

---

## Tabla de Esfuerzo Estimado

| Tarea | Fase | Horas estimadas | Dependencias | Responsable sugerido |
|-------|------|:---------------:|--------------|----------------------|
| T-01 | F1 | 4 | — | Ambos |
| T-02 | F1 | 6 | T-01 | Integrante A |
| T-03 | F1 | 3 | T-02 | Integrante A |
| T-04 | F2 | 6 | T-01, T-02, T-03 | Integrante A |
| T-05 | F2 | 3 | T-04 | Ambos |
| T-06 | F2 | 6 | T-02, T-04 | Integrante A |
| T-07 | F2 | 6 | T-02, T-04 | Integrante A |
| T-08 | F2 | 5 | T-02, T-04 | Integrante A |
| T-09 | F2 | 8 | T-04, T-06 | Integrante A |
| T-10 | F2 | 8 | T-04, T-06, T-09 | Integrante A |
| T-11 | F2 | 5 | T-02, T-04, T-10 | Integrante A |
| T-12 | F2 | 6 | T-02, T-04, T-06, T-09, T-10, T-11 | Integrante A |
| T-13 | F2 | 4 | T-04 | Integrante A |
| T-14 | F3 | 6 | T-04 | Integrante B |
| T-15 | F3 | 8 | T-14, T-06 | Integrante B |
| T-16 | F3 | 6 | T-14, T-09 | Integrante B |
| T-17 | F3 | 8 | T-14, T-10 | Integrante B |
| T-18 | F3 | 8 | T-14, T-05, T-07, T-08, T-11, T-12 | Integrante B |
| T-19 | F4 | 6 | T-05, T-14, T-15, T-16, T-17, T-18 | Ambos |
| T-20 | F4 | 6 | T-19 | Ambos |
| T-21 | F4 | 4 | T-01 a T-20 | Ambos |
| **Total** | | **122** | | |

**Total estimado:** ~122 horas de esfuerzo combinado para dos personas (suma exacta de todas las filas).