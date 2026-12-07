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
| **ACT-02** | **Encargado de Laboratorio** | Principal (Operativo / Custodia) | Responsable exclusivo de la ventanilla física del laboratorio. Valida la identidad del estudiante, ejecuta la entrega física de solicitudes autorizadas, recibe los equipos devueltos y reporta daños físicos detectados únicamente durante la recepción física en la devolución. Tiene la facultad de cancelar solicitudes aprobadas que no hayan sido recogidas tras un tiempo prudencial. |
| **ACT-03** | **Docente** | Principal (Académico / Autorizador) | Responsable de la validación académica de las solicitudes que los estudiantes le dirigen personalmente. Es el único actor facultado para autorizar o rechazar solicitudes pendientes que le han sido asignadas por el solicitante. No gestiona inventario ni realiza entregas en ventanilla. |
| **ACT-04** | **Estudiante** | Principal (Solicitante / Beneficiario) | Usuario solicitante del servicio. Consulta el catálogo completo de equipos individuales en tiempo real (todos los estados operativos), elige a un docente específico para su validación y crea solicitudes de préstamo, cancela sus solicitudes no entregadas y monitorea su historial personal. |

### 1.2 Actores Secundarios / De Soporte

| Código | Actor | Tipo | Descripción y Justificación del Rol |
| :--- | :--- | :--- | :--- |
| **ACT-SYS** | **Sistema (Motor de Reglas y Cálculo Dinámico)** | Secundario (Servicio del Sistema) | Entidad no humana compuesta por la lógica del servidor que evalúa en tiempo de consulta el estado dinámico de vencimiento, valida el bloqueo automático del estudiante y garantiza la atomicidad y consistencia de las transacciones. |

---

## 2. Matriz Detallada de Actores, Responsabilidades, Operaciones y Permisos

| Actor | Responsabilidad Principal | Operaciones Permitidas | Permisos Requeridos (Nivel RBAC Servidor) | Restricciones de Ámbito y Seguridad |
| :--- | :--- | :--- | :--- | :--- |
| **ACT-01**<br>Administrador | Gobernanza institucional, control de usuarios y catálogo de inventario | • Registrar, editar y cambiar estado de cuentas de usuario.<br>• Crear y editar laboratorios.<br>• Gestionar catálogo de equipos: crear, consultar, editar datos técnicos, cambiar estado administrativo (mantenimiento) y dar de baja lógica (`Dado de Baja`).<br>• Registrar daños o fallas detectados fuera de un proceso de préstamo (mantenimiento/baja).<br>• Consultar todos los reportes de daño y resolver técnica y administrativamente las incidencias para cerrarlas.<br>• Consultar historial global transversal. | `users:*`<br>`labs:*`<br>`items:create`<br>`items:read_all`<br>`items:update`<br>`items:status_admin`<br>`items:delete_logic`<br>`incidents:read_all`<br>`incidents:resolve`<br>`history:read_all` | • No puede eliminar físicamente equipos con historial (`RN-07`).<br>• No puede solicitar préstamos.<br>• No puede autorizar solicitudes.<br>• No puede registrar entregas ni devoluciones físicas en ventanilla. |
| **ACT-02**<br>Encargado de Laboratorio | Custodia física de ventanilla y control de entregas/recepciones | • Consultar solicitudes aprobadas de su laboratorio pendientes de entrega.<br>• Registrar la entrega física de un equipo aprobado.<br>• Registrar la devolución física completa y reportar daños detectados en ese momento.<br>• Cancelar solicitudes aprobadas que no fueron recogidas por el estudiante.<br>• Consultar listado de equipos y su estado en su laboratorio asignado.<br>• Consultar préstamos activos y devoluciones pendientes. | `requests:read_approved_lab`<br>`loans:deliver`<br>`loans:return`<br>`requests:cancel_approved`<br>`incidents:create`<br>`items:read_lab` | • No gestiona el catálogo (altas/ediciones/bajas).<br>• No puede crear solicitudes ni autorizarlas.<br>• No puede resolver ni cerrar incidencias. |
| **ACT-03**<br>Docente | Validación académica y autorización de solicitudes dirigidas | • Consultar solicitudes de préstamo que le han sido dirigidas personalmente por los estudiantes.<br>• Autorizar o rechazar dichas solicitudes con motivo obligatorio en caso de rechazo.<br>• Consultar catálogo completo de equipos e historial de sus autorizaciones. | `requests:read_directed`<br>`requests:approve`<br>`requests:reject`<br>`items:read_all` | • No puede registrar entregas ni recepciones físicas.<br>• No gestiona el catálogo de inventario. |
| **ACT-04**<br>Estudiante | Solicitud y uso académico de equipos | • Consultar catálogo completo de equipos (lectura de todos los estados operativos para ver disponibilidad).<br>• Elegir a un docente y crear solicitud de préstamo con motivo y fecha compromiso.<br>• Cancelar su solicitud propia si aún no ha sido entregada físicamente.<br>• Consultar su estado de cuenta, historial personal, reportes de daño propios y bloqueos activos. | `items:read_all`<br>`requests:create`<br>`requests:cancel_own`<br>`incidents:read_own`<br>`history:read_own` | • Bloqueo automático si tiene adeudos o daños (`RN-01`).<br>• No puede modificar solicitudes de otros ni cerrar incidencias. |

---

## 3. Matriz de Actores vs. Módulos Funcionales del Sistema

*Convenciones:* **C** (Crear), **R** (Consultar / Lectura), **U** (Editar / Actualizar), **D** (Baja lógica / Desactivar, sin borrado físico según `RN-07`), **X** (Ejecutar acción de negocio), **—** (Sin acceso).

| Módulo Funcional / Entidad | Administrador (`ACT-01`) | Encargado de Laboratorio (`ACT-02`) | Docente (`ACT-03`) | Estudiante (`ACT-04`) |
| :--- | :---: | :---: | :---: | :---: |
| **M1: Usuarios y Roles** | C, R, U, D [Todo] | — | — | — |
| **M2: Catálogo de Inventario** | C, R, U, D [Baja lógica] | R [Lab] | R [Todo] | R [Todo - Lectura] |
| **M3: Solicitudes (Creación y Consulta)** | R [Todo] | R [Aprobadas / Lab] | R [Dirigidas] | C, R, X [Propio] |
| **M3: Autorización / Rechazo** | — | — | X [Dirigidas] | — |
| **M3: Cancelación por No Reclamo** | — | X [Lab] | — | — |
| **M4: Entrega y Recepción Física** | — | X [Lab] | — | — |
| **M5: Reporte de Daños (En Recepción)** | R [Todo] | C [Lab] | — | R [Propio] |
| **M5: Reporte de Daños (Administrativo)** | C, X [Todo] | — | — | — |
| **M5: Resolución de Incidencias** | X [Todo] | — | — | — |
| **M6: Consultas e Historial** | R [Todo Global] | R [Lab] | R [Propio] | R [Propio] |

---

## 4. Análisis de Conflictos Potenciales y Resolución

### Conflicto 1: Gestión de Inventario
* **Riesgo:** Encargado alterando el catálogo de equipos de forma discrecional.
* **Resolución:** Los permisos de creación, edición y baja lógica están restringidos al Administrador (`RN-07`). El Encargado solo afecta el estado operativo a través de transacciones de ventanilla (entrega/recepción).

### Conflicto 2: Equipos "Atrapados" en Reserva
* **Riesgo:** Estudiante no reclama un equipo aprobado y este queda reservado indefinidamente, impidiendo su uso por otros.
* **Resolución:** Se otorga permiso al Encargado de Laboratorio para cancelar solicitudes aprobadas que no fueron recogidas, liberando el equipo al estado `Disponible`.

### Conflicto 3: Daños fuera de Préstamo
* **Riesgo:** Encargado intentando reportar daños de equipos que no están en proceso de devolución (ej. equipos en estante).
* **Resolución:** El Encargado solo reporta daños durante la recepción física. Daños detectados en equipos guardados o por causas externas son gestionados exclusivamente por el Administrador mediante el módulo de inventario/mantenimiento.

### Conflicto 4: Aprobación de Solicitudes
* **Riesgo:** Docente aprobando solicitudes que no le corresponden o de alumnos que no conoce.
* **Resolución:** El Estudiante debe elegir explícitamente al Docente al crear la solicitud. El sistema solo muestra al Docente las solicitudes que le fueron dirigidas expresamente por el solicitante.

### Conflicto 5: Aprobación Concurrente sobre un Mismo Equipo (Condición de Carrera)
* **Riesgo:** Dos docentes intentan aprobar al mismo tiempo dos solicitudes distintas dirigidas al mismo equipo individual que figuraba como `Disponible`, provocando una doble asignación en ventanilla.
* **Resolución:** Conforme a `RNF-02`, la autorización (`requests:approve`) se ejecuta dentro de una transacción atómica en base de datos con bloqueo sobre el registro del equipo. La primera transacción que se confirme cambia el equipo a `Reservado` y la solicitud a `Aprobada`; la segunda detecta que el equipo ya no está `Disponible` y rechaza la operación con un error controlado.

### Conflicto 6: Desbloqueo Manual o Discrecional de Estudiantes Sancionados
* **Riesgo:** Que algún actor (Administrador, Encargado o Docente) intente quitar manualmente el bloqueo de un estudiante con préstamos vencidos o daños sin resolver, vulnerando la regla `RN-01`.
* **Resolución:** No existe ninguna bandera editable ni permiso manual para activar o levantar el bloqueo de un estudiante. El bloqueo se evalúa automáticamente por `ACT-SYS` en tiempo de consulta (`RN-01`, `RN-08`) según existan préstamos `En Préstamo` con fecha compromiso vencida o incidencias abiertas, y solo se levanta de forma automática cuando el estudiante devuelve el equipo vencido en ventanilla o cuando el Administrador resuelve y cierra la incidencia correspondiente (`incidents:resolve`).

---

## 5. Respuestas a Interrogantes Clave

1. **¿Faltan actores?** No. Los roles definidos cubren el flujo de punta a punta: Solicitante (Estudiante), Autorizador (Docente), Custodio (Encargado) y Gestor (Administrador).
2. **¿Responsabilidades duplicadas?** No. Se separó la gestión del catálogo (Administrador) de la operación física (Encargado), y la autorización académica (Docente) de la entrega de bienes (Encargado).
3. **¿Un alumno puede modificar una incidencia de otro?** No. El estudiante tiene acceso de solo lectura únicamente a sus propios datos e historial.
4. **¿Quién puede cerrar una incidencia?** Únicamente el Administrador. El Encargado reporta el problema al recibir, pero la resolución y cierre es un acto administrativo.
5. **¿Qué operaciones requieren autorización?** El préstamo requiere autorización académica del Docente y validación física del Encargado. El cierre de incidencias y cambios estructurales en el catálogo requieren autorización del Administrador.

---

## 6. Lineamientos para la Fase 3 (Arquitectura del Sistema)

1. **Middlewares de RBAC obligatorios en backend:** Cada ruta o controlador debe verificar la sesión activa y el rol del usuario autenticado contra los permisos definidos en esta matriz.
2. **Validación de estados en máquina finita:** Los cambios de estado de préstamos e inventario deben validarse estrictamente en el servidor para evitar transiciones inválidas.
3. **Consistencia de datos:** Los modelos deben garantizar la integridad referencial para asegurar la trazabilidad total del sistema (quién solicitó, quién autorizó, quién entregó y quién recibió).

---

## Estado del Documento

Matriz de actores actualizada con los permisos explícitos de inventario (acordes con `RN-07`), los accesos de consulta necesarios en la matriz de módulos y los conflictos de concurrencia y bloqueo automático. En espera de aprobación para avanzar a la Fase 3.  
**Fase 3:** En esta siguiente etapa procederemos a proponer y seleccionar la **Arquitectura del Sistema**, todavía sin diseñar la base de datos.

