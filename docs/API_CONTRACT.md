# Contrato de API — LabControl

**Proyecto:** LabControl — Sistema Web de Gestión de Inventario y Préstamo de Equipos  
**Versión:** 1.0  
**Backend:** Node.js + Express + TypeScript  
**Autenticación:** JWT (Bearer token en header `Authorization`)  
**Formato:** JSON

---

## 1. Convenciones generales

### Base URL
- Desarrollo: `http://localhost:3000`
- Producción: `http://localhost` (vía nginx proxy)

### Encabezados
- `Content-Type: application/json` en peticiones con body.
- `Authorization: Bearer <jwt>` en rutas protegidas.

### Códigos de respuesta
| Código | Significado |
|--------|-------------|
| 200 | Éxito (GET, PATCH, DELETE) |
| 201 | Recurso creado (POST) |
| 400 | Error de validación (Zod) o referencia inválida (FK) |
| 401 | No autenticado / token inválido / cuenta inactiva |
| 403 | Sin permiso para el rol |
| 404 | Recurso no encontrado |
| 409 | Conflicto (duplicado UNIQUE, regla de negocio, concurrencia) |
| 500 | Error interno del servidor |

### Formato de error
```json
{
  "error": "Mensaje descriptivo",
  "code": "CODIGO_DE_ERROR"
}
```

### Formato de error de validación (Zod / 400)
```json
{
  "error": "Datos de entrada inválidos",
  "code": "VALIDATION_ERROR",
  "details": [
    { "path": "email", "message": "El correo debe ser válido" }
  ]
}
```

---

## 2. Autenticación (RF-01)

### `POST /api/auth/login` (público)
Body:
```json
{ "email": "string", "password": "string" }
```
Respuesta 200:
```json
{
  "token": "string (JWT)",
  "user": { "id": number, "email": "string", "name": "string", "role": "ACT-01\|ACT-02\|ACT-03\|ACT-04", "laboratoryId": number\|null }
}
```
Errores: 401 credenciales inválidas / cuenta inactiva.

### `GET /api/auth/me` (protegida: `MW_AUTH`)
Respuesta 200:
```json
{ "id": number, "email": "string", "name": "string", "role": "string", "laboratoryId": number\|null, "activo": boolean }
```

### `GET /api/test-protected` (protegida: `MW_AUTH` → `MW_RBAC(['users:*'])`)
Solo `ACT-01`. Respuesta 200:
```json
{ "message": "Acceso autorizado: sesión + rol activo + permisos válidos" }
```

---

## 3. Equipos (RF-04, RF-05) — `/api/equipments`

Solo `ACT-01` puede escribir. Todos los roles autenticados pueden leer.

### `GET /api/equipments`
Query params opcionales:
- `laboratoryId`: number
- `category`: string
- `status`: `Disponible\|Reservado\|EnPrestamo\|Danado\|EnMantenimiento\|DadoDeBaja`
- `search`: string (filtra por códigoInstitucional o name)

Respuesta 200: array de equipos.

### `GET /api/equipments/:id`
Respuesta 200: un equipo. 404 si no existe.

### `POST /api/equipments` (`ACT-01`)
Body:
```json
{
  "codigoInstitucional": "string (único)",
  "name": "string",
  "brand": "string",
  "model": "string",
  "category": "string",
  "description": "string",
  "status": "Disponible\|EnMantenimiento\|DadoDeBaja",
  "statusReason": "string",
  "laboratoryId": number
}
```
Respuesta 201: equipo creado.  
Errores: 400 Zod, 409 código duplicado (`P2002`).

### `PATCH /api/equipments/:id` (`ACT-01`)
Body parcial con campos editables.  
Errores: 400 Zod, 404 no encontrado, 409 código duplicado.

### `PATCH /api/equipments/:id/status` (`ACT-01`)
Body:
```json
{ "status": "Disponible\|EnMantenimiento\|DadoDeBaja", "statusReason": "string" }
```
**RN-07:** `DadoDeBaja` permitido aunque tenga historial cerrado. Bloquea 409 si tiene préstamo activo (`Reservado\|EnPrestamo`) o incidencia `Abierta`.

---

## 4. Usuarios (RF-02) — `/api/users`

Solo `ACT-01` puede gestionar.

### `GET /api/users`
Respuesta 200: array de usuarios (sin password).

### `GET /api/users/teachers` (`ACT-01`, `ACT-04`)
Respuesta 200: array de `{ id: number, name: string }` de docentes activos (`ACT-03`).

### `POST /api/users` (`ACT-01`)
Body:
```json
{ "email": "string (único)", "password": "string", "name": "string", "roleId": number, "laboratoryId": number\|null }
```
Respuesta 201: usuario creado (sin password).  
Errores: 400 Zod, 409 email duplicado (`P2002`).

### `PATCH /api/users/:id` (`ACT-01`)
Body parcial (email, name, roleId, laboratoryId, activo).  
Errores: 400 Zod, 404 no encontrado, 409 email duplicado.

### `PATCH /api/users/:id/status` (`ACT-01`)
Body: `{ "activo": boolean }`

### `POST /api/users/:id/reset-password` (`ACT-01`)
Respuesta 200:
```json
{ "temporaryPassword": "string" }
```
La contraseña se guarda hasheada y se devuelve una sola vez.

---

## 5. Laboratorios (RF-03) — `/api/laboratories`

### `GET /api/laboratories`
Todos los roles autenticados. Respuesta 200: array.

### `POST /api/laboratories` (`ACT-01`)
Body: `{ "name": "string (único)", "activo": boolean }`  
Respuesta 201. Errores: 400 Zod, 409 nombre duplicado.

### `PATCH /api/laboratories/:id` (`ACT-01`)
Body parcial. Errores: 400 Zod, 404, 409 nombre duplicado.

### `PATCH /api/laboratories/:id/toggle` (`ACT-01`)
Body: `{ "activo": boolean }`

---

## 6. Solicitudes (RF-06, RF-07) — `/api/requests`

### `POST /api/requests` (`ACT-04`)
Body:
```json
{ "equipmentId": number, "teacherId": number, "dueDate": "ISO date", "reason": "string" }
```
Valida bloqueo RN-01 y equipo `Disponible` (RN-02).  
Respuesta 201. Errores: 400 Zod, 403 bloqueado, 409 equipo no disponible.

### `GET /api/requests`
`ACT-04`: solicitudes propias. `ACT-01`: todas. `ACT-02`: aprobadas de su lab. `ACT-03`: dirigidas a él.

### `POST /api/requests/:id/cancel` (`ACT-04`)
Solo si `Pendiente` o `Aprobada` y sin entrega. Libera equipo si `Aprobada`.

### `POST /api/requests/:id/cancel-by-assistant` (`ACT-02`)
Solo si `Aprobada` y sin entrega. Libera equipo.

---

## 7. Autorización Docente (RF-08) — `/api/requests/:id/approve`, `/api/requests/:id/reject`

### `POST /api/requests/:id/approve` (`ACT-03`, dueño de la solicitud)
Transacción atómica con bloqueo de fila.  
Respuesta 200: solicitud `Aprobada`, equipo `Reservado`, préstamo `Reservado`.  
Error 409 si otro docente ya aprobó ese equipo (concurrencia RNF-02).

### `POST /api/requests/:id/reject` (`ACT-03`)
Body: `{ "reason": "string (obligatorio)" }`  
Respuesta 200: solicitud `Rechazada`, equipo `Disponible`.  
Error 400 si falta motivo.

---

## 8. Entrega y Devolución (RF-09, RF-10, RF-12) — `/api/loans`

### `POST /api/loans/:id/deliver` (`ACT-02`, lab del equipo)
Body: `{ "notes": "string (observaciones de salida)" }`  
Valida `Loan.status === 'Reservado'`.  
Respuesta 200: préstamo `EnPrestamo`, equipo `EnPrestamo`.

### `POST /api/loans/:id/return` (`ACT-02`)
Body: `{ "notes": "string", "hasDamage": boolean, "damageDescription": "string (requerido si hasDamage)" }`  
Valida `Loan.status === 'EnPrestamo'`.  
- Sin daño: préstamo `Devuelto`, equipo `Disponible`.  
- Con daño: préstamo `ConIncidencia`, equipo `Dañado`, incidencia `Abierta` (misma transacción).

---

## 9. Incidencias (RF-12, RF-14) — `/api/incidents`

### `GET /api/incidents`
`ACT-01`: todas. `ACT-02`: de su lab. `ACT-04`: propias.

### `PATCH /api/incidents/:id/resolve` (`ACT-01`)
Body: `{ "resolutionNotes": "string", "newEquipmentStatus": "Disponible\|EnMantenimiento\|DadoDeBaja" }`  
Respuesta 200: incidencia `Cerrada`, equipo actualizado.

**Nota:** No existe ruta separada `POST /incidents/:loanId`. Los daños se reportan solo dentro de la devolución (`POST /api/loans/:id/return`).

---

## 10. Dashboard e Historial (RF-11, RF-15, RN-08)

### `GET /api/dashboard/student` (`ACT-04`)
Solicitudes propias, préstamos activos/vencidos, estado de bloqueo (RN-01/RN-08).

### `GET /api/dashboard/teacher` (`ACT-03`)
Solicitudes dirigidas (pendientes, autorizadas, rechazadas).

### `GET /api/dashboard/lab-assistant` (`ACT-02`)
Solicitudes aprobadas pendientes de entrega, préstamos activos, devoluciones pendientes de su lab.

### `GET /api/dashboard/admin` (`ACT-01`)
Resumen global: equipos por estado, préstamos vencidos, incidencias abiertas.

### `GET /api/history/equipment/:id` (`ACT-01`)
Cronológico completo: solicitudes, préstamos, incidencias, cambios de estado.

### `GET /api/history/student/:id` (`ACT-01`, `ACT-04` propio)
Préstamos, solicitudes, incidencias del estudiante.

---

## 11. Enums exactos (Prisma)

| Enum | Valores |
|------|---------|
| `EquipmentStatus` | `Disponible`, `Reservado`, `EnPrestamo`, `Danado`, `EnMantenimiento`, `DadoDeBaja` |
| `RequestStatus` | `Pendiente`, `Aprobada`, `Rechazada`, `Cancelada`, `CanceladaPorEncargado` |
| `LoanStatus` | `Reservado`, `EnPrestamo`, `Devuelto`, `ConIncidencia`, `Cancelado` |
| `IncidentStatus` | `Abierta`, `Cerrada` |

---

## 12. Matriz de permisos por rol

| Permiso | ACT-01 Admin | ACT-02 Encargado | ACT-03 Docente | ACT-04 Estudiante |
|---------|:---:|:---:|:---:|:---:|
| `users:*` | ✅ | — | — | — |
| `labs:*` | ✅ | — | — | — |
| `items:create` | ✅ | — | — | — |
| `items:read_all` | ✅ | — | ✅ | ✅ |
| `items:read_lab` | — | ✅ | — | — |
| `items:update` | ✅ | — | — | — |
| `items:status_admin` | ✅ | — | — | — |
| `items:delete_logic` | ✅ | — | — | — |
| `requests:create` | — | — | — | ✅ |
| `requests:read_own` | — | — | — | ✅ |
| `requests:cancel_own` | — | — | — | ✅ |
| `requests:read_directed` | — | — | ✅ | — |
| `requests:approve` | — | — | ✅ | — |
| `requests:reject` | — | — | ✅ | — |
| `requests:read_approved_lab` | — | ✅ | — | — |
| `requests:cancel_approved` | — | ✅ | — | — |
| `loans:deliver` | — | ✅ | — | — |
| `loans:return` | — | ✅ | — | — |
| `incidents:create` | — | ✅ | — | — |
| `incidents:read_own` | — | — | — | ✅ |
| `incidents:read_all` | ✅ | — | — | — |
| `incidents:resolve` | ✅ | — | — | — |
| `history:read_all` | ✅ | — | — | — |
| `history:read_own` | — | — | ✅ | ✅ |
| `dashboard:read_global` | ✅ | — | — | — |
| `dashboard:read_lab` | — | ✅ | — | — |
| `dashboard:read_own` | — | — | ✅ | ✅ |

---

## 13. Fuera del alcance (no implementar)
Sin email/SMTP, sin PDF/CSV, sin RFID, sin lotes, sin pagos, sin multi-sede, sin app móvil nativa, sin notificaciones, sin adjuntos de archivos.

