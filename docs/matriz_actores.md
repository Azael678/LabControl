# Matriz de Actores y Responsabilidades — LabControl

**Proyecto:** LabControl — Sistema Web de Gestión de Inventario y Préstamo de Equipos en Laboratorios Universitarios  
**Fase:** Fase 2 — Especificación de Actores, Matriz de Permisos y Delimitación de Responsabilidades  
**Documento base:** `docs/ANALISIS_PROBLEMA.md`  

---

## 1. Identificación y Clasificación de Actores

El modelo de control de acceso basado en roles (**RBAC**) de LabControl se fundamenta en la estricta segregación de funciones (SoD, *Segregation of Duties*) y el principio de mínimo privilegio. Para un desarrollo acotado a un equipo de hasta dos desarrolladores, el sistema define **cuatro actores humanos principales** y **un actor de soporte del sistema**, garantizando que ninguna entidad concentre simultáneamente la solicitud, la autorización, la custodia física y la administración del catálogo.

### 1.1 Actores Principales (Humanos)

| Código | Actor | Tipo | Descripción y Justificación del Rol |
| :--- | :--- | :--- | :--- |
| **ACT-01** | **Administrador del Sistema** | Principal (Gobernanza / Catálogo) | Responsable exclusivo del catálogo de inventario de equipos individuales, el catálogo básico de laboratorios y la gestión de cuentas de usuario. Actúa además como autoridad administrativa para el cierre y resolución de incidencias por daño o pérdida. No aprueba préstamos ni ejecuta entregas físicas. |
| **ACT-02** | **Encargado de Laboratorio** | Principal (Operativo / Custodia) | Responsable exclusivo de la ventanilla física del laboratorio. Valida la identidad del estudiante, ejecuta la entrega física de solicitudes autorizadas por un docente, recibe los equipos devueltos y reporta daños físicos en texto. No gestiona altas/bajas de inventario ni autoriza solicitudes. |
| **ACT-03** | **Docente** | Principal (Académico / Autorizador) | Responsable de la validación académica de las solicitudes de préstamo generadas por los estudiantes. Es el único actor facultado para autorizar o rechazar solicitudes pendientes, registrando el motivo en caso de rechazo. No gestiona inventario ni realiza entregas en ventanilla. |
| **ACT-04** | **Estudiante** | Principal (Solicitante / Beneficiario) | Usuario solicitante del servicio. Consulta el catálogo y disponibilidad de equipos individuales en tiempo real, crea solicitudes de préstamo con motivo y fecha compromiso, cancela sus solicitudes no entregadas y monitorea su historial y estatus personal. No puede autorizarse a sí mismo ni modificar inventario o incidencias. |

### 1.2 Actores Secundarios / De Soporte

| Código | Actor | Tipo | Descripción y Justificación del Rol |
| :--- | :--- | :--- | :--- |
| **ACT-SYS** | **Sistema (Motor de Reglas y Cálculo Dinámico)** | Secundario (Servicio del Sistema) | Entidad no humana compuesta por la lógica del servidor que evalúa en tiempo de consulta el estado dinámico de vencimiento (`Vencido` si `fecha_actual > fecha_compromiso`), valida el bloqueo automático fijo del estudiante (`RN-01`) y garantiza la atomicidad y consistencia de las transacciones (`RNF-02`, `RNF-03`). |

---

## 2. Matriz Detallada de Actores, Responsabilidades, Operaciones y Permisos

En la siguiente tabla se especifica cada operación elemental del sistema, asociando el actor facultado, su responsabilidad operativa y los permisos requeridos a nivel de control de acceso en servidor:

| Actor | Responsabilidad Principal | Operaciones Permitidas | Permisos Requeridos (Nivel RBAC Servidor) | Restricciones de Ámbito y Seguridad |
| :--- | :--- | :--- | :--- | :--- |
| **ACT-01**<br>Administrador | Gobernanza institucional, control de usuarios y catálogo de inventario | • Registrar, editar y cambiar estado de cuentas de usuario.<br>• Restablecer credenciales de acceso.<br>• Crear y editar laboratorios.<br>• Registrar equipos individuales (altas con código/serie único).<br>• Editar datos técnicos de equipos.<br>• Realizar cambio de estado administrativo de equipos (mantenimiento / retorno).<br>• Dar de baja lógica (`Dado de Baja`) equipos con motivo.<br>• Registrar resolución técnica/administrativa y cerrar incidencias de daño.<br>• Consultar historial global transversal. | `users:create`<br>`users:read`<br>`users:update`<br>`labs:create`<br>`labs:update`<br>`labs:read`<br>`items:create`<br>`items:update`<br>`items:delete_logic`<br>`items:status_admin`<br>`incidents:resolve`<br>`history:read_all` | • No puede solicitar préstamos.<br>• No puede autorizar solicitudes académicas.<br>• No puede registrar entregas ni devoluciones físicas en ventanilla.<br>• No puede eliminar físicamente equipos con historial (`RN-07`). |
| **ACT-02**<br>Encargado de Laboratorio | Custodia física de ventanilla, verificación de estado de equipos y reporte de daños | • Consultar solicitudes autorizadas asignadas a su laboratorio.<br>• Registrar entrega física de equipo aprobado con notas de salida.<br>• Registrar devolución física completa de equipo con notas de retorno.<br>• Reportar daño físico o anomalía detectada en recepción.<br>• Consultar listado de equipos y su estado en su laboratorio.<br>• Consultar préstamos activos y devoluciones pendientes. | `loans:deliver`<br>`loans:return`<br>`incidents:create`<br>`loans:read_approved`<br>`loans:read_active`<br>`items:read_lab` | • No puede crear, editar ni dar de baja equipos en el catálogo.<br>• No puede crear solicitudes de préstamo.<br>• No puede autorizar ni rechazar solicitudes.<br>• No puede cerrar ni resolver incidencias de daño.<br>• Solo opera sobre entregas previamente aprobadas por un docente. |
| **ACT-03**<br>Docente | Validación académica y autorización de solicitudes de préstamo estudiantiles | • Consultar solicitudes de préstamo pendientes de su materia/asignatura.<br>• Autorizar solicitud de préstamo académica.<br>• Rechazar solicitud de préstamo con motivo obligatorio en texto.<br>• Consultar catálogo de equipos y disponibilidad.<br>• Consultar su historial de autorizaciones y rechazos emitidos. | `requests:read_pending`<br>`requests:approve`<br>`requests:reject`<br>`items:read_catalog`<br>`requests:read_history_own` | • No puede registrar entregas físicas ni recepciones.<br>• No puede gestionar catálogo de inventario.<br>• No puede cerrar incidencias ni aplicar sanciones.<br>• No puede autorizar solicitudes de equipos que ya no se encuentren disponibles. |
| **ACT-04**<br>Estudiante | Solicitud y uso de equipos individuales para actividades académicas | • Consultar catálogo de equipos disponibles en tiempo real.<br>• Crear solicitud de préstamo de equipo individual con fecha compromiso y motivo.<br>• Cancelar su solicitud propia si está `Pendiente` o `Aprobada` (antes de la entrega física).<br>• Consultar estado de sus solicitudes vigentes y préstamos activos.<br>• Consultar su historial personal y adeudos/bloqueos activos. | `items:read_available`<br>`requests:create`<br>`requests:cancel_own`<br>`requests:read_own`<br>`loans:read_own`<br>`incidents:read_own` | • No puede solicitar si tiene préstamos vencidos o daños abiertos (`RN-01`).<br>• No puede modificar ni consultar solicitudes de otros estudiantes.<br>• No puede crear, modificar ni cerrar incidencias.<br>• No puede autorizar solicitudes.<br>• No puede registrar entregas ni devoluciones. |
| **ACT-SYS**<br>Sistema | Integridad transaccional y reglas de negocio automatizadas | • Calcular dinámicamente el estatus `Vencido` en tiempo de consulta.<br>• Validar condición de bloqueo de estudiante al crear solicitud.<br>• Cambiar automáticamente el equipo a `Reservado` tras autorización docente.<br>• Cambiar automáticamente el equipo a `En Préstamo` tras entrega física.<br>• Cambiar automáticamente el equipo a `Dañado` tras reporte de daño del encargado.<br>• Asegurar atomicidad mediante transacciones en BD. | `sys:dynamic_overdue`<br>`sys:validate_eligibility`<br>`sys:transition_state`<br>`sys:transaction_lock` | • Opera de manera determinista según las reglas de negocio codificadas, sin intervención discrecional. |

---


## 3. Matriz de Actores vs. Módulos Funcionales del Sistema

La siguiente matriz contrasta los actores del sistema con los módulos funcionales y entidades de negocio de LabControl. Define el nivel de acceso permitido mediante las acciones **C** (Crear / Alta), **R** (Lectura / Consulta), **U** (Actualización / Edición), **D** (Baja Lógica / Desactivación), **X** (Ejecución de acción de negocio de estado) y **—** (Sin acceso / Bloqueado en servidor).

*Convenciones de alcance:*
* `[Todo]`: Acceso global transversal sobre todos los registros.
* `[Propio]`: Restringido estrictamente a los registros generados por o asignados al usuario en sesión.
* `[Lab]`: Restringido al laboratorio donde opera el encargado.
* `[Acad]`: Restringido a las asignaturas o solicitudes asignadas al docente.

| Módulo Funcional / Entidad | Administrador (`ACT-01`) | Encargado de Laboratorio (`ACT-02`) | Docente (`ACT-03`) | Estudiante (`ACT-04`) |
| :--- | :---: | :---: | :---: | :---: |
| **M1: Autenticación y Sesión** | R, U [Propio], X | R, U [Propio], X | R, U [Propio], X | R, U [Propio], X |
| **M1: Cuentas de Usuario y Roles** | C, R [Todo], U [Todo], D [Todo] | — | — | — |
| **M2: Catálogo de Laboratorios** | C, R [Todo], U [Todo], D [Todo] | R [Todo] | R [Todo] | R [Todo] |
| **M2: Inventario de Equipos Individuales** | C, R [Todo], U [Todo], D [Baja lógica], X [Mant] | R [Lab] | R [Todo] | R [Disponibles] |
| **M3: Solicitudes de Préstamo (Creación y Cancelación)** | R [Todo] | R [Aprobadas / Lab] | R [Acad] | C, R [Propio], X [Cancelar Propia] |
| **M3: Autorización / Rechazo Académico** | — | — | X [Aprobar / Rechazar Acad] | — |
| **M4: Entrega Física en Ventanilla** | — | X [Entregar Lab] | — | — |
| **M4: Devolución Física en Ventanilla** | — | X [Recibir Lab] | — | — |
| **M5: Reporte de Incidencias / Daños** | R [Todo] | C, R [Lab] | — | R [Propio] |
| **M5: Resolución / Cierre de Incidencias** | U, X [Cerrar/Resolver Todo] | — | — | — |
| **M5: Estado de Bloqueo por Sanción** | R [Todo] | R [Ventanilla] | — | R [Propio] |
| **M6: Consultas e Historial Cronológico** | R [Todo Global] | R [Historial Lab] | R [Historial Académico] | R [Historial Propio] |

---


## 4. Análisis de Conflictos Potenciales de Permisos y Responsabilidades

Antes de proceder al diseño de la arquitectura física y el modelo de datos, es indispensable identificar los posibles conflictos de permisos, riesgos de evasión de flujo y colisiones operativas entre actores, estableciendo la resolución técnica obligatoria en servidor para cada caso:

### Conflicto 1: Duplicidad o interferencia en la gestión del inventario (Administrador vs. Encargado)
* **Descripción del riesgo:** Que un Encargado de Laboratorio intente crear nuevos equipos, modificar especificaciones o dar de baja un equipo dañado directamente desde su interfaz de ventanilla.
* **Impacto:** Pérdida de gobernanza global del catálogo institucional, alteración no autorizada de códigos patrimoniales o eliminación de equipos sin auditoría.
* **Resolución arquitectónica:** Los endpoints de creación, modificación, mantenimiento administrativo y baja lógica (`/api/items/*` con verbos `POST`, `PUT`, `PATCH`, `DELETE`) exigirán exclusivamente el rol `ACT-01 (Administrador)`. La interfaz del Encargado no expondrá formularios de catálogo; su única forma de afectar el estado de un equipo es a través de las transacciones operativas de entrega, devolución y reporte de daño en recepción.

### Conflicto 2: Entrega en ventanilla omitiendo la autorización docente (Bypass de flujo)
* **Descripción del riesgo:** Que un Encargado entregue físicamente un equipo a un estudiante que se presentó en ventanilla sin una solicitud formalmente autorizada por un docente (estado `Pendiente` o sin registro).
* **Impacto:** Pérdida de justificación académica del préstamo, anulación del rol docente y descontrol sobre quién avala el uso del equipo.
* **Resolución arquitectónica:** La regla de negocio `RN-03` se aplica estrictamente en el backend: la operación de entrega (`POST /api/loans/{id}/deliver`) solo aceptará transicionar solicitudes cuyo estado previo sea estrictamente `Aprobada` (autorizada por un docente). Si la solicitud está en estado `Pendiente`, `Rechazada` o `Cancelada`, el servidor responderá con un error `409 Conflict` / `422 Unprocessable Entity`, impidiendo la entrega.

### Conflicto 3: Intento de alteración o borrado de incidencias por parte del estudiante o encargado
* **Descripción del riesgo:** Que un estudiante intente borrar o modificar el reporte de daño asociado a su préstamo para eludir el bloqueo, o que un encargado intente "perdonar" o cerrar la incidencia sin intervención administrativa.
* **Impacto:** Impunidad ante daños físicos al patrimonio universitario y falta de trazabilidad en la custodia.
* **Resolución arquitectónica:** Los estudiantes solo poseen permiso de lectura restringido a sus propios registros (`incidents:read_own`). Los endpoints de creación de incidencia (`POST /api/incidents`) están restringidos al rol `Encargado`, y los de resolución/cierre (`PUT /api/incidents/{id}/resolve`) están restringidos exclusivamente al `Administrador`. Ningún actor tiene permiso de borrado físico (`DELETE`) sobre la tabla de incidencias (`RNF-05`).

### Conflicto 4: Aprobación concurrente sobre un mismo equipo individual (Condición de carrera)
* **Descripción del riesgo:** Dos docentes intentan autorizar de forma casi simultánea dos solicitudes distintas enviadas por diferentes estudiantes para el mismo equipo que se encontraba `Disponible`.
* **Impacto:** Doble asignación (overbooking) del mismo bien físico, generando un conflicto irresoluble en la ventanilla del laboratorio.
* **Resolución arquitectónica:** Cumplimiento de `RNF-02`: la transacción de autorización (`requests:approve`) debe ejecutarse con nivel de aislamiento transaccional y bloqueo pesimista/optimista sobre el registro del equipo. La primera transacción cambia el equipo a `Reservado` y la solicitud a `Aprobada`; la segunda transacción detecta inmediatamente que el equipo ya no está `Disponible` y aborta la operación con un mensaje explicativo y código de error controlado.

### Conflicto 5: Levantamiento indebido o discrecional de bloqueos a estudiantes sancionados
* **Descripción del riesgo:** Que un encargado o docente intente "desbloquear manualmente" a un estudiante moroso o con un daño pendiente para permitirle solicitar otro equipo.
* **Impacto:** Inconsistencia con la regla fija `RN-01` y trato preferencial no regulado.
* **Resolución arquitectónica:** En LabControl **no existe una bandera manual de "bloqueado/desbloqueado"** editable por los usuarios. El bloqueo es una **regla calculada dinámicamente**: el sistema consulta directamente si el estudiante posee algún préstamo en estado `En Préstamo` con `fecha_compromiso < NOW()` o alguna incidencia en estado `Abierta`. Por tanto, el único medio legítimo para que un estudiante recupere su elegibilidad es que devuelva físicamente el equipo en ventanilla (con el Encargado) o que el Administrador cierre formalmente la incidencia.

### Conflicto 6: Cancelación de una solicitud cuando el equipo ya fue entregado físicamente
* **Descripción del riesgo:** Que un estudiante ejecute la acción de "cancelar solicitud" justo después de que el encargado le entregó el equipo o mientras está en proceso de entrega.
* **Impacto:** Discrepancia donde el estudiante tiene el equipo en mano pero en el sistema la solicitud figura cancelada y el equipo figura disponible.
* **Resolución arquitectónica:** La cancelación por parte del estudiante (`requests:cancel_own`) valida atómicamente que el estado actual sea `Pendiente` o `Aprobada`. Si el estado ya transicionó a `En Préstamo` (entregado), la operación es rechazada inmediatamente con error `400 Bad Request`.

---


## 5. Respuestas Puntuales y Justificadas a las Interrogantes de Diseño

A continuación se dan respuestas directas, exhaustivas y técnicamente fundamentadas a las cinco interrogantes clave del análisis:

### 1. ¿Faltan actores?
**No, no faltan actores.**  
Para el alcance formal acordado (un sistema web MVP viable para ser construido y probado rigurosamente por un equipo máximo de dos personas), los cuatro actores humanos definidos (**Administrador**, **Encargado de Laboratorio**, **Docente** y **Estudiante**) junto con el actor secundario **Sistema (ACT-SYS)** cubren de manera completa, coherente y suficiente todas las fases del ciclo de vida del préstamo y del inventario individual:
* La **iniciación de la necesidad** recae en quien la tiene: el Estudiante (`ACT-04`).
* La **justificación y filtro académico** recae en el Docente (`ACT-03`).
* La **custodia y verificación física presencial** recae en el Encargado (`ACT-02`).
* La **gobernanza institucional del catálogo, cuentas y arbitraje administrativo** recae en el Administrador (`ACT-01`).
* El **cálculo dinámico de vencimientos y la consistencia transaccional** recae en el Sistema (`ACT-SYS`).

Roles más complejos como *Técnico de Mantenimiento Externo*, *Jefe de Compras Patrimoniales*, *Auditor Contable* o *Cajero de Multas* fueron descartados deliberadamente en la Sección 5.2 de `ANALISIS_PROBLEMA.md` para evitar sobreingeniería (*scope creep*) y mantener el proyecto demostrable en una entrega académica.

---

### 2. ¿Existen responsabilidades duplicadas?
**No, se eliminaron todas las duplicidades.**  
En el borrador preliminar existían solapamientos graves (el Administrador y el Encargado gestionaban inventario simultáneamente; el Encargado y el Administrador aprobaban solicitudes; los encargados tenían reglas de auto-aprobación a pesar de no solicitar). Tras la reestructuración aprobada, cada acción crítica posee **un único actor facultado para escribir o mutar el estado**:
* **Gestión del Catálogo de Inventario:** Exclusiva del **Administrador (`ACT-01`)**. El Encargado no puede dar de alta, editar ni dar de baja equipos.
* **Creación de Solicitudes:** Exclusiva del **Estudiante (`ACT-04`)**. Ningún otro rol puede generar solicitudes en su nombre.
* **Autorización Académica:** Exclusiva del **Docente (`ACT-03`)**. El Encargado no autoriza solicitudes.
* **Entrega y Recepción Física en Ventanilla:** Exclusiva del **Encargado de Laboratorio (`ACT-02`)**. Ni el Administrador ni el Docente entregan equipos físicos.
* **Reporte de Daños Físicos:** Exclusivo del **Encargado de Laboratorio (`ACT-02`)** durante la ventanilla de devolución.
* **Cierre Administrativo de Daños:** Exclusivo del **Administrador (`ACT-01`)**.

---

### 3. ¿Un alumno puede modificar una incidencia de otro alumno?
**No, bajo ninguna circunstancia.**  
El estudiante carece por completo de permisos de modificación (`UPDATE`) o eliminación (`DELETE`) sobre el módulo de incidencias:
* Un estudiante **no puede modificar, alterar ni borrar** incidencias de otros alumnos, ni tampoco las suyas propias.
* El rol Estudiante solo cuenta con el permiso `incidents:read_own`, lo que le permite únicamente consultar en su perfil si tiene un reporte de daño abierto asociado a un préstamo previo, a fin de conocer la causa de su bloqueo dinámico (`RN-01`).
* Cualquier intento de invocar endpoints de actualización sobre incidencias desde la cuenta de un estudiante es interceptado por los middlewares de autorización del servidor, respondiendo con código HTTP `403 Forbidden`.

---
### 4. ¿Quién puede cerrar una incidencia?
**Únicamente el Administrador del Sistema (`ACT-01`).**  
Existe una separación clara entre el reporte operativo y la resolución administrativa:
1. El **Encargado de Laboratorio (`ACT-02`)** es quien **detecta y reporta** el daño físico en ventanilla durante la devolución (`RF-12`), lo que cambia automáticamente el equipo a estado `Dañado` y abre la incidencia. El encargado no tiene privilegios para cerrarla, condonarla ni archivarla.
2. El **Administrador del Sistema (`ACT-01`)** es la única autoridad con el permiso `incidents:resolve` (`RF-14`). Para cerrar una incidencia, el Administrador debe registrar la resolución técnica/administrativa en texto (p. ej., "Equipo reparado por garantía", "Reposición acordada con el alumno", "Baja definitiva por daño irreparable") y reasignar el estado operativo del equipo (`Disponible`, `En Mantenimiento` o `Dado de Baja`), liberando con ello el bloqueo del estudiante.

---

### 5. ¿Qué operaciones requieren autorización?
En el flujo operativo de LabControl, las siguientes operaciones requieren autorización explícita para completarse:

1. **La Solicitud de Préstamo de Equipo:** Requiere la **autorización obligatoria del Docente (`ACT-03`)** (`RF-08`, `RN-03`). Ninguna solicitud puede pasar a la fase de entrega física sin que el docente valide la justificación académica de la práctica.
2. **La Entrega Física del Activo en Ventanilla:** Requiere la **validación presencial del Encargado de Laboratorio (`ACT-02`)** (`RF-09`), quien corrobora físicamente la identidad del estudiante y verifica en pantalla que la solicitud cuente con el estatus de aprobación emitido por el docente antes de entregar el equipo y registrar su salida.
3. **El Cierre / Resolución de Incidencias y Desbloqueo del Estudiante:** Requiere la **autorización exclusiva del Administrador del Sistema (`ACT-01`)** (`RF-14`), evitando que sanciones por daños sean levantadas de manera informal.
4. **La Baja Lógica o Cambio Administrativo a Mantenimiento:** Requiere la **autorización y registro del Administrador (`ACT-01`)** (`RF-04`), exigiendo un motivo documentado en texto para evitar la desaparición no rastreable de activos.
5. **La Creación de Cuentas y Asignación de Roles:** Requiere la **autorización del Administrador (`ACT-01`)** (`RF-02`), impidiendo registros arbitrarios con privilegios elevados.

---

## 6. Lineamientos para la Arquitectura y Modelado (Fase 3)

1. **Middlewares de RBAC obligatorios en backend:** Cada ruta de API o controlador debe contar con un guardián de autorización que verifique la sesión activa y el rol del usuario autenticado contra los permisos definidos en esta matriz.
2. **Validación de estados en máquina finita:** Los cambios de estado de préstamos (`Pendiente` → `Aprobada`/`Rechazada` → `En Préstamo` → `Devuelto`) e inventario (`Disponible` → `Reservado` → `En Préstamo` → `Disponible`/`Dañado`) deben validarse estrictamente a nivel de servicio y persistencia.
3. **Consistencia de claves foráneas:** Los modelos de datos deben garantizar que un préstamo conserve referencias inmutables al estudiante (`usuario_solicitante_id`), al docente (`usuario_autorizador_id`), al encargado de entrega (`usuario_entrega_id`) y al encargado de recepción (`usuario_recepcion_id`), respaldando la trazabilidad total del sistema.

---

## Estado del Documento

Matriz de actores y permisos completada en su totalidad conforme al análisis del problema acotado y las reglas del dominio.

**Documento guardado en `docs/matriz_actores.md` y `matriz_actores.md`. En espera de aprobación o indicación para avanzar a la siguiente fase (Fase 3: Diseño Arquitectónico y Modelo de Datos).**


