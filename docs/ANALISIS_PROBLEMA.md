# Documento de Análisis de Sistemas y Especificación Inicial — LabControl

**Propósito del documento:** Establecer la línea base corregida y acotada del análisis del problema, actores, alcance, requerimientos funcionales, requerimientos no funcionales verificables, reglas de negocio y riesgos del sistema web **LabControl**, viable para su desarrollo académico por un equipo máximo de dos personas, previo a la elaboración de la matriz de actores, diseño arquitectónico y modelado de datos.

---

## 1. Identificación de Actores Involucrados

El ecosistema operativo del sistema contempla exactamente **cuatro actores humanos** con responsabilidades estrictamente segregadas bajo un modelo de control de acceso basado en roles (RBAC), eliminando duplicidades operativas y administrativas:

| Código | Actor | Responsabilidades Estrictas en el Sistema |
| :--- | :--- | :--- |
| **ACT-01** | **Administrador del Sistema** | Gestiona exclusivamente el **catálogo de inventario** (altas, ediciones y bajas lógicas de equipos individuales, así como el catálogo básico de laboratorios) y las **cuentas de usuario** (alta, asignación de rol, estado activo/suspendido y restablecimiento de acceso). Asimismo, gestiona el cierre administrativo de incidencias de daño una vez evaluadas o atendidas. No aprueba préstamos académicos ni realiza entregas/recepciones físicas. |
| **ACT-02** | **Encargado de Laboratorio** | Se enfoca únicamente en la operación física en ventanilla: registrar la **entrega física** de equipos cuyas solicitudes ya fueron autorizadas por un docente, registrar la **recepción/devolución física** y **reportar daños** detectados durante la devolución o revisión. No crea, edita ni da de baja equipos del catálogo de inventario, no crea solicitudes ni autoriza o rechaza préstamos. |
| **ACT-03** | **Docente** | Tiene la responsabilidad principal de **autorizar o rechazar las solicitudes de préstamo** enviadas por los estudiantes, validando su pertinencia académica y registrando el motivo cuando corresponda un rechazo. Puede consultar el catálogo de equipos y el historial de solicitudes bajo su revisión. No gestiona inventario ni registra entregas físicas. |
| **ACT-04** | **Estudiante** | Usuario solicitante final. Puede consultar la disponibilidad en tiempo real de equipos individuales, **crear solicitudes de préstamo** especificando equipo, motivo académico y fecha compromiso de devolución, cancelar solicitudes aún no entregadas y **consultar el estado e historial** de sus solicitudes, préstamos y bloqueos vigentes. |

### Justificación de análisis y supuestos del apartado

* **Justificación:** La separación estricta de funciones garantiza el principio de mínimo privilegio y elimina la duplicidad de inventario entre Administrador y Encargado: el catálogo pertenece exclusivamente al Administrador (`ACT-01`), la validación académica al Docente (`ACT-03`), la custodia física al Encargado (`ACT-02`) y la solicitud al Estudiante (`ACT-04`). De este modo, ningún actor concentra el flujo completo de creación, aprobación y entrega.
* **[Supuesto A-1.1]:** El sistema opera para una única institución/campus (sin estructura multi-sede) con un catálogo simple de laboratorios para ubicar físicamente los equipos.
* **[Supuesto A-1.2]:** El registro de un equipo en LabControl inicia cuando el Administrador lo da de alta en el catálogo de inventario; no existe integración con áreas externas de compras o contabilidad patrimonial.
* **[Supuesto A-1.3]:** Todos los usuarios cuentan con una cuenta institucional o credenciales registradas administradas por `ACT-01`.

---

## 2. Descripción Formal del Problema

### 2.1 Situación actual y deficiencias detectadas

En los laboratorios universitarios, el control del inventario de equipos individuales (laptops, proyectores, osciloscopios, multímetros, cámaras u otros equipos serializados) y el seguimiento de sus préstamos se realiza mediante registros manuales en papel, hojas de cálculo aisladas o acuerdos verbales. Esta falta de centralización y estandarización impide responder de manera inmediata y confiable:

* Qué equipos individuales existen y en qué laboratorio se encuentran registrados.
* Cuál es el estado operativo actual de cada equipo (`Disponible`, `Reservado`, `En Préstamo`, `En Mantenimiento`, `Dañado` o `Dado de Baja`).
* Qué estudiante tiene asignado un equipo específico, qué docente autorizó la solicitud y qué encargado realizó la entrega física.
* Qué préstamos han superado su fecha compromiso de devolución o qué estudiantes mantienen daños sin resolver.

### 2.2 Impacto organizacional y operativo

* **Falta de trazabilidad en la cadena de custodia:** Ante un retraso o daño en un equipo, resulta difícil reconstruir quién solicitó, quién autorizó y quién entregó o recibió el bien.
* **Inconsistencias y duplicidad de registros:** Las bitácoras manuales propician omisiones, errores de captura o asignación simultánea de un mismo equipo.
* **Descontrol en sanciones operativas:** Sin un registro centralizado, un estudiante con un equipo vencido o dañado puede volver a solicitar otro equipo en un laboratorio distinto o en otro turno.

### Justificación de análisis y supuestos del apartado

* **Justificación:** El problema central requiere estandarizar tanto el estado del inventario individual como el flujo único y trazable de préstamo (`Solicitud` → `Autorización` → `Entrega` → `Devolución/Incidencia`).
* **[Supuesto A-2.1]:** Todo el inventario gestionado por LabControl corresponde exclusivamente a **equipos individuales identificables** (con código institucional o número de serie único). No se gestionan consumibles ni materiales por lote o cantidad.
* **[Supuesto A-2.2]:** La institución dispone de conectividad en red y navegadores web estándar en las áreas de laboratorio para operar la aplicación centralizada.

---

## 3. Objetivo General del Sistema

Desarrollar una aplicación web centralizada denominada **LabControl** que automatice, estandarice y asegure la gestión del inventario de equipos individuales y el ciclo completo de préstamos en los laboratorios universitarios (solicitud estudiantil, autorización docente, entrega y devolución física por encargado, y control de daños y vencimientos), garantizando la trazabilidad de custodia, el control de acceso por roles en servidor y la integridad de los datos.

### Justificación de análisis y supuestos del apartado

* **Justificación:** El objetivo integra de forma realista el control de inventario individual y el flujo completo de préstamo con roles claramente delimitados, ajustado a un alcance verificable dentro de un proyecto académico de tiempo limitado.
* **[Supuesto A-3.1]:** LabControl operará como fuente única de consulta y registro para los préstamos de equipos individuales de los laboratorios participantes.

---

## 4. Objetivos Específicos

1. **Centralizar el catálogo de equipos individuales:** Permitir al Administrador gestionar altas, ediciones y bajas lógicas de equipos serializados por laboratorio, manteniendo visible su estado operativo actual.
2. **Estandarizar el flujo único de préstamo:** Formalizar la secuencia obligatoria de solicitud (`ACT-04`), autorización o rechazo (`ACT-03`), entrega física (`ACT-02`) y devolución física (`ACT-02`) con fecha compromiso de devolución.
3. **Garantizar la trazabilidad y custodia por evento:** Registrar en cada transición del préstamo la identidad del actor responsable, la marca temporal y las observaciones en texto sobre el estado físico del equipo.
4. **Controlar el estado de vencimiento y daños en tiempo real:** Calcular dinámicamente los préstamos vencidos al consultar contra la fecha compromiso, cambiar automáticamente a `Dañado` cualquier equipo con reporte de daño en devolución y bloquear nuevas solicitudes de estudiantes con adeudos o incidencias abiertas.
5. **Asegurar la integridad y segregación de roles desde el servidor:** Impedir acciones fuera de rol, evitar asignaciones concurrentes de un mismo equipo y proteger la consistencia relacional de los datos almacenados.

### Justificación de análisis y supuestos del apartado

* **Justificación:** Cada objetivo responde directamente a las fallas operativas detectadas, eliminando procesos complejos innecesarios para concentrarse en la solidez del flujo principal.
* **[Supuesto A-4.1]:** El cálculo de préstamos vencidos se realizará de forma dinámica al momento de consultar el sistema, comparando la fecha y hora actual contra la fecha compromiso registrada.


---

## 5. Alcance del Proyecto

### 5.1 Dentro del alcance (MVP Académico — Equipo de hasta 2 desarrolladores)

* Gestión de cuentas de usuario y autenticación con control de acceso basado en los cuatro roles (`ACT-01`, `ACT-02`, `ACT-03`, `ACT-04`).
* Gestión del catálogo básico de laboratorios y del inventario de **equipos individuales** (alta, edición, baja lógica y actualización administrativa de estado) exclusivamente por el Administrador.
* Consulta de disponibilidad de equipos individuales por parte de los usuarios autenticados.
* Flujo único de préstamo de equipo individual:
  1. Solicitud por el Estudiante (con motivo académico y fecha compromiso de devolución) o cancelación antes de la entrega.
  2. Autorización o rechazo por el Docente (con motivo en texto obligatorio al rechazar).
  3. Entrega física registrada por el Encargado de Laboratorio (con observaciones en texto).
  4. Devolución física completa registrada por el Encargado de Laboratorio (con observaciones en texto).
* Cálculo dinámico del estado `Vencido` al consultar préstamos activos cuya fecha compromiso haya expirado.
* Registro de reporte de daño por el Encargado durante la devolución o revisión física, cambiando automáticamente el estado del equipo a `Dañado` y generando una incidencia abierta vinculada al préstamo y al estudiante.
* Regla fija de bloqueo automático que impide crear nuevas solicitudes al estudiante que tenga al menos un préstamo vencido o un daño sin resolver, hasta la devolución o cierre administrativo de la incidencia por el Administrador.
* Consulta en pantalla del estado de solicitudes, préstamos activos/vencidos e historial cronológico por equipo y por estudiante (conservando baja lógica para equipos con historial).

### 5.2 Fuera del alcance (Exclusiones explícitas)

Se conservan las exclusiones fundamentales de dominio y se descartan explícitamente funcionalidades de sobreingeniería para mantener viable el proyecto:

* Gestión contable, depreciación financiera, facturación o procesos de adquisición/compras de activos.
* Control de acceso físico mediante hardware (torniquetes, cerraduras electrónicas o sensores RFID automáticos).
* Administración académica de calificaciones, horarios completos de asignaturas o inscripción escolar.
* Aplicación móvil nativa dedicada (el acceso en dispositivos móviles se cubrirá mediante interfaz web adaptable).
* Gestión de consumibles de un solo uso sin retorno (reactivos químicos, papelería desechable, etc.).
* Cobro automatizado de multas económicas mediante pasarelas de pago.
* Gestión de inventario por lotes o cantidad y devoluciones parciales (solo se manejan equipos individuales completos).
* Reservas por ventanas horarias futuras, prórrogas o renovaciones, y expiración automática por tiempos de tolerancia.
* Préstamos directos en ventanilla que omitan la autorización previa del Docente.
* Estructura organizacional multi-sede y administración de horarios de apertura/cierre de laboratorio.
* Motor configurable de políticas y sanciones por rol o laboratorio.
* Envío de notificaciones por correo electrónico mediante servidores SMTP.
* Carga de archivos adjuntos o fotografías (todas las observaciones y reportes serán únicamente en texto).
* Exportación de reportes a archivos PDF o CSV (la consulta de historial y listados se realiza dentro de la aplicación web).

### Justificación de análisis y supuestos del apartado

* **Justificación:** Recortar funciones accesorias (lotes, ventanas horarias, SMTP, adjuntos, exportadores y motores de reglas) concentra el esfuerzo de dos desarrolladores en entregar un sistema robusto, seguro, transaccionalmente íntegro y completamente demostrable.
* **[Supuesto A-5.1]:** Las sanciones por retraso o daño se limitan al bloqueo fijo dentro de la aplicación web (sin multas monetarias ni correos externos).
* **[Supuesto A-5.2]:** El acceso se realizará desde navegadores web estándar en escritorio o móvil mediante diseño web adaptable.


---

## 6. Requerimientos Funcionales

Los requerimientos se clasifican por prioridad según el criterio MoSCoW simplificado: **Alta** (Esencial para el flujo principal) y **Media** (Importante de soporte).

### Módulo 1: Autenticación, Usuarios y Catálogo de Inventario

| ID | Descripción del Requerimiento | Actores | Prioridad |
| :--- | :--- | :--- | :--- |
| **RF-01** | El sistema debe permitir autenticar a los usuarios mediante credenciales registradas y aplicar permisos estrictos en el servidor según su rol (`ACT-01`, `ACT-02`, `ACT-03`, `ACT-04`). | Todos | Alta |
| **RF-02** | El sistema debe permitir al Administrador gestionar las cuentas de usuario (alta, asignación/cambio de rol, activación/suspensión y restablecimiento de contraseña). | ACT-01 | Alta |
| **RF-03** | El sistema debe permitir al Administrador gestionar el catálogo básico de laboratorios (crear, editar y activar/desactivar ubicaciones de laboratorio). | ACT-01 | Alta |
| **RF-04** | El sistema debe permitir al Administrador gestionar el catálogo de equipos individuales: alta (código único institucional o número de serie, nombre, marca, modelo, categoría, laboratorio asignado y descripción en texto), edición de datos, cambio administrativo de estado (p. ej., envío/retorno de `En Mantenimiento`) y baja lógica (`Dado de Baja`) con motivo en texto. | ACT-01 | Alta |
| **RF-05** | El sistema debe permitir buscar y filtrar equipos individuales por laboratorio, categoría, código, nombre y estado operativo en tiempo real. | Todos | Alta |

### Módulo 2: Flujo de Solicitud, Autorización, Entrega y Devolución

| ID | Descripción del Requerimiento | Actores | Prioridad |
| :--- | :--- | :--- | :--- |
| **RF-06** | El sistema debe permitir al Estudiante crear una solicitud de préstamo para un equipo individual disponible, especificando el equipo, la fecha compromiso de devolución y el motivo académico o asignatura en texto. | ACT-04 | Alta |
| **RF-07** | El sistema debe permitir al Estudiante cancelar su propia solicitud mientras se encuentre en estado `Pendiente` o `Aprobada` antes de que ocurra la entrega física, liberando el equipo en caso de haber sido aprobado. | ACT-04 | Media |
| **RF-08** | El sistema debe permitir al Docente consultar las solicitudes pendientes y autorizarlas o rechazarlas, exigiendo un motivo en texto cuando la solicitud sea rechazada. | ACT-03 | Alta |
| **RF-09** | El sistema debe permitir al Encargado de Laboratorio consultar las solicitudes aprobadas y registrar la entrega física del equipo al estudiante, actualizando su estado a `En Préstamo` y guardando observaciones en texto sobre la condición física de salida. | ACT-02 | Alta |
| **RF-10** | El sistema debe permitir al Encargado de Laboratorio registrar la devolución física completa de un equipo en préstamo, anotando observaciones en texto sobre su estado de retorno y restableciendo su disponibilidad (`Disponible`) cuando no existan daños. | ACT-02 | Alta |
| **RF-11** | El sistema debe calcular dinámicamente el estado `Vencido` al consultar cualquier préstamo activo (`En Préstamo`) cuya fecha compromiso de devolución haya sido superada respecto a la fecha y hora actual. | Todos (Cálculo en consulta) | Alta |

### Módulo 3: Incidencias por Daño, Bloqueo Fijo e Historial

| ID | Descripción del Requerimiento | Actores | Prioridad |
| :--- | :--- | :--- | :--- |
| **RF-12** | El sistema debe permitir al Encargado de Laboratorio reportar un daño o incidencia en texto durante la devolución o revisión física de un equipo, vinculando el reporte al préstamo y al estudiante responsable, y cambiando automáticamente el estado del equipo a `Dañado`. | ACT-02 | Alta |
| **RF-13** | El sistema debe validar automáticamente al intentar crear una solicitud de préstamo que el estudiante no tenga préstamos vencidos ni incidencias de daño abiertas sin resolver, bloqueando la creación de nuevas solicitudes en caso contrario. | ACT-04 (Validación de sistema) | Alta |
| **RF-14** | El sistema debe permitir al Administrador registrar el cierre o resolución administrativa de una incidencia de daño (en texto) y actualizar el estado del equipo correspondiente (p. ej., a `Disponible`, `En Mantenimiento` o `Dado de Baja`), levantando el bloqueo asociado a dicha incidencia. | ACT-01 | Media |
| **RF-15** | El sistema debe mostrar vistas de consulta en pantalla según el rol: estado de solicitudes propias, préstamos activos/vencidos e historial personal para el Estudiante (`ACT-04`); historial de autorizaciones para el Docente (`ACT-03`); entregas y devoluciones pendientes para el Encargado (`ACT-02`); e historial cronológico completo por equipo y por estudiante para el Administrador (`ACT-01`). | Todos | Alta |

### Justificación de análisis y supuestos del apartado

* **Justificación:** Los 15 requerimientos funcionales cubren de extremo a extremo el ciclo real del proyecto sin ambigüedades ni solapamientos de rol. Todas las observaciones se registran en texto plano y el vencimiento se determina dinámicamente al consultar, evitando trabajos programados innecesarios.
* **[Supuesto A-6.1]:** Cada solicitud y préstamo corresponde a un equipo individual específico para simplificar el control de estados y concurrencia.


---

## 7. Requerimientos No Funcionales

Se definen requerimientos no funcionales **concretos, técnicos y directamente demostrables durante las pruebas del proyecto académico**:

| ID | Categoría | Especificación del Requerimiento Verificable | Forma de Verificación en Pruebas |
| :--- | :--- | :--- | :--- |
| **RNF-01** | Seguridad y Control de Acceso en Servidor (RBAC) | Toda ruta, endpoint y acción de negocio debe validar en el servidor la sesión autenticada y el rol del usuario (`ACT-01` a `ACT-04`), impidiendo que cualquier usuario ejecute operaciones o acceda a recursos que no correspondan a su rol. Las contraseñas deben almacenarse con hash criptográfico unidireccional seguro. | Pruebas de autorización intentando ejecutar acciones entre roles distintos (ej. estudiante intentando aprobar o encargado intentando crear un equipo), verificando rechazo `401`/`403` y almacenamiento cifrado de contraseñas. |
| **RNF-02** | Atomicidad y Control de Concurrencia en Préstamos | Las operaciones críticas de aprobación, cancelación, entrega y devolución deben ejecutarse dentro de transacciones atómicas en base de datos, impidiendo que dos peticiones simultáneas aprueben o entreguen el mismo equipo individual a dos solicitudes distintas. | Pruebas transaccionales o de peticiones concurrentes sobre el mismo equipo verificando que solo una operación procede y la segunda es rechazada sin duplicar asignación. |
| **RNF-03** | Integridad Referencial y Consistencia de Datos | La base de datos debe garantizar mediante llaves foráneas, restricciones de nulidad, llaves únicas y validaciones de estado que nunca se almacenen registros incompletos, huérfanos o rotos (p. ej., un préstamo sin equipo o sin estudiante válido, o códigos de inventario duplicados), aplicando baja lógica (`Dado de Baja`) para equipos con historial. | Inspección de restricciones del esquema y pruebas negativas intentando insertar registros incompletos, duplicados o eliminar físicamente equipos con historial. |
| **RNF-04** | Confiabilidad de Rutas y Manejo de Peticiones | Todas las rutas del sistema deben responder correctamente ante peticiones válidas, errores de validación (campos obligatorios o transiciones de estado inválidas), accesos no autorizados y recursos inexistentes, devolviendo códigos HTTP y mensajes controlados sin errores no manejados ni caídas del servidor. | Pruebas integrales de todas las rutas/endpoints con casos válidos, datos inválidos (`400`/`422`), rutas inexistentes (`404`) y verificación de ausencia de errores `500` no controlados. |
| **RNF-05** | Trazabilidad e Inmutabilidad del Historial | Los préstamos concluidos y las incidencias registradas no deben eliminarse físicamente; cada evento crítico debe conservar el identificador del actor responsable y la marca temporal exacta de ejecución. | Revisión de registros en base de datos tras completar ciclos de préstamo, daño y baja lógica comprobando la permanencia íntegra del historial. |
| **RNF-06** | Usabilidad Web Adaptable | La interfaz web debe ser funcional y legible en navegadores modernos de escritorio y dispositivos móviles (Chrome, Edge, Firefox) sin requerir complementos externos ni aplicaciones nativas. | Pruebas funcionales en navegador de escritorio y vista móvil verificando el flujo completo de extremo a extremo. |

### Justificación de análisis y supuestos del apartado

* **Justificación:** Se sustituyen métricas de infraestructura o SLA empresariales imposibles de medir en una entrega escolar por criterios verificables en código, base de datos y pruebas funcionales/de rutas.
* **[Supuesto A-7.1]:** El sistema utilizará un único huso horario oficial configurado en el servidor para evaluar de forma consistente la fecha compromiso de devolución.


---

## 8. Reglas de Negocio

Las siguientes reglas rigen el comportamiento del dominio de manera obligatoria:

* **RN-01 (Bloqueo fijo por préstamo vencido o daño sin resolver):** Únicamente pueden crear nuevas solicitudes de préstamo los estudiantes con cuenta `Activa` que **no** posean ningún préstamo activo vencido ni ninguna incidencia de daño abierta sin resolver al momento de solicitar.
* **RN-02 (Exclusividad de equipos individuales):** Un equipo individual cuyo estado operativo sea `Reservado` (aprobado pendiente de entrega), `En Préstamo`, `En Mantenimiento`, `Dañado` o `Dado de Baja` no puede ser solicitado ni aprobado/entregado en otro préstamo mientras permanezca en dicha condición.
* **RN-03 (Flujo obligatorio sin omisión de autorización):** Todo préstamo debe seguir estrictamente la secuencia: `Solicitud (Estudiante)` → `Autorización (Docente)` → `Entrega Física (Encargado)` → `Devolución Física (Encargado)`. Ningún equipo puede ser entregado físicamente sin autorización previa de un Docente.
* **RN-04 (Segregación estricta de responsabilidades entre actores):** Cada actor actúa únicamente dentro de su ámbito asignado: el Estudiante no puede aprobar ni entregar sus solicitudes; el Docente no puede registrar entregas físicas ni modificar el catálogo de inventario; el Encargado de Laboratorio no puede crear solicitudes, aprobar/rechazar préstamos ni dar de alta, editar o dar de baja equipos del catálogo; y el Administrador no puede autorizar préstamos académicos ni registrar entregas/devoluciones físicas.
* **RN-05 (Trazabilidad obligatoria en cada evento):** Cada transición del ciclo del préstamo y cada reporte o cierre de incidencia debe registrar obligatoriamente al usuario autenticado que realizó la acción y la fecha/hora de registro.
* **RN-06 (Cambio automático a estado Dañado ante incidencias en devolución):** Si durante la devolución o revisión física el Encargado reporta un daño en el equipo, el sistema debe cambiar automáticamente el estado operativo del equipo a `Dañado` (impidiendo su solicitud o entrega a otro usuario) y crear una incidencia abierta vinculada al préstamo y al estudiante responsable.
* **RN-07 (Baja lógica obligatoria para equipos con historial):** Un equipo individual que haya participado en al menos un préstamo o incidencia no puede ser eliminado físicamente del sistema; únicamente puede cambiar al estado `Dado de Baja` conservando toda su trazabilidad histórica.
* **RN-08 (Cálculo dinámico de vencimiento):** Un préstamo en estado `En Préstamo` cuya fecha compromiso de devolución sea anterior a la fecha y hora actual de consulta se considera dinámicamente `Vencido`, activando de inmediato la restricción establecida en `RN-01` hasta que se registre su devolución física.

### Justificación de análisis y supuestos del apartado

* **Justificación:** Se corrige la contradicción detectada entre las reglas anteriores y las capacidades reales de cada actor (`RN-04`), se conserva la protección de inventario con historia (`RN-07`), el bloqueo por daño (`RN-06`) y se reemplaza el motor configurable por una regla fija clara y auditable (`RN-01`, `RN-08`).
* **[Supuesto A-8.1]:** Cuando una solicitud es aprobada por el Docente (`ACT-03`), el equipo pasa a estado `Reservado` para impedir que otro estudiante o docente lo tome mientras espera su entrega física en ventanilla; si el estudiante cancela antes de la entrega (`RF-07`) o el docente rechaza la solicitud pendiente, el equipo permanece o vuelve a `Disponible`.


---

## 9. Posibles Riesgos del Proyecto

| ID | Categoría | Riesgo Identificado | Probabilidad / Impacto | Justificación y Estrategia de Mitigación Propuesta |
| :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | Seguridad / Control de Acceso | **Evasión de permisos por rol desde el cliente:** Si las validaciones de rol solo se aplican en la interfaz visual, un usuario podría invocar rutas del servidor que no le corresponden (p. ej., un estudiante intentando autorizar solicitudes o un encargado alterando inventario). | Media / Alto | **Mitigación:** Implementar verificación estricta de sesión y rol en cada ruta y controlador del servidor (`RNF-01`), respaldada con pruebas explícitas de autorización y denegación de accesos cruzados (`401`/`403`). |
| **RSK-02** | Concurrencia e Integridad | **Doble asignación de un mismo equipo individual:** Dos docentes intentando autorizar de forma casi simultánea solicitudes distintas dirigidas al mismo equipo disponible. | Media / Alto | **Mitigación:** Ejecutar operaciones de cambio de estado dentro de transacciones atómicas con validación y bloqueo a nivel de base de datos (`RNF-02`), garantizando que solo una proceda y la otra sea rechazada limpiamente. |
| **RSK-03** | Consistencia de Datos | **Registros iniciales incompletos o códigos duplicados:** Ingreso erróneo de equipos sin código único institucional o con campos requeridos omitidos al poblar la base de datos. | Alta / Medio | **Mitigación:** Imponer restricciones de unicidad, no nulidad y llaves foráneas estrictas en el motor de base de datos (`RNF-03`), impidiendo el guardado de información rota o huérfana. |
| **RSK-04** | Alcance y Plazos | **Expansión descontrolada del alcance (Scope Creep):** Intentar incorporar tardíamente préstamos por lotes, pasarelas de pago, correos SMTP o reportes exportables complejos durante la fase de desarrollo. | Media / Alto | **Mitigación:** Mantener de forma estricta la frontera del alcance delimitada en la Sección 5 y posponer toda función extra fuera del MVP para iteraciones posteriores a la entrega académica. |
| **RSK-05** | Operación | **Retención prolongada de equipos en estado Reservado:** Que un estudiante no asista a recoger físicamente un equipo aprobado sin haber cancelado su solicitud en el sistema. | Media / Medio | **Mitigación:** Habilitar la función de cancelación previa por el estudiante (`RF-07`) y proveer al encargado una vista clara y ordenada de solicitudes aprobadas pendientes de entrega para dar seguimiento físico inmediato. |

### Justificación de análisis y supuestos del apartado

* **Justificación:** Los riesgos identificados se enfocan en factores técnicos y de gestión directamente controlables y demostrables por el equipo de dos desarrolladores (RBAC en servidor, concurrencia en transacciones, integridad referencial y disciplina de alcance).
* **[Supuesto A-9.1]:** El equipo de desarrollo verificará el cumplimiento de cada requerimiento mediante pruebas de caja negra y pruebas de integración sobre las rutas del sistema antes de la presentación final.

---

## Estado del Documento

Línea base de análisis corregida y ajustada en su totalidad con base en los requerimientos del proyecto académico, sin inclusión de código, diagramas ni diseño de base de datos.


