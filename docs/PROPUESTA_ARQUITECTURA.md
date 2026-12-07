# Propuesta de Arquitectura de Software — LabControl

**Proyecto:** LabControl — Sistema Web de Gestión de Inventario y Préstamo de Equipos en Laboratorios Universitarios  
**Fase:** Fase 3 — Propuesta, Evaluación y Selección de la Arquitectura del Sistema  
**Documentos base de referencia:**  
- `docs/ANALISIS_PROBLEMA.md` (Línea base del problema, requerimientos y reglas de negocio)  
- `docs/matriz_actores.md` (RBAC, permisos por módulo y resolución de conflictos)

---

## 1. Introducción y Criterios Arquitectónicos

El propósito de este documento es evaluar rigurosamente tres alternativas arquitectónicas para el sistema web **LabControl**, con el objetivo de seleccionar la estructura más adecuada para su desarrollo y demostración por un **equipo de dos desarrolladores** bajo un marco de tiempo limitado.

### 1.1 Premisas y Restricciones del Sistema
Toda propuesta arquitectónica en LabControl debe respetar los compromisos funcionales y no funcionales aprobados:
1. **Segregación estricta de funciones (RBAC en Servidor - `RNF-01`):** Cuatro roles humanos (`ACT-01 Administrador`, `ACT-02 Encargado`, `ACT-03 Docente`, `ACT-04 Estudiante`) cuyas autorizaciones deben ser verificadas de manera inmutable en el backend.
2. **Consistencia transaccional y control de concurrencia (`RNF-02`, `RNF-03`):** Prevenir doble asignación en aprobaciones concurrentes del mismo equipo individual mediante transacciones atómicas con aislamiento sobre el almacenamiento.
3. **Cálculo dinámico de estado y bloqueo automático (`ACT-SYS`, `RN-01`, `RN-08`):** Sin procesos en segundo plano complejos ni banderas booleanas manuales; el servidor calcula vencimientos e impone bloqueos en tiempo de consulta.
4. **Trazabilidad obligatoria y baja lógica (`RN-05`, `RN-07`):** Equipos con historial de préstamos o incidencias nunca se eliminan físicamente.
5. **Usabilidad web adaptable (`RNF-06`):** Operación en escritorios de laboratorio y dispositivos móviles de estudiantes sin aplicaciones nativas.
6. **Exclusiones estrictas del MVP:** Sin pasarelas de pago, sin servicios de correo SMTP, sin lectura por hardware RFID, sin gestión de inventario por lotes y sin arquitecturas distribuidas complejas.

### 1.2 Criterios de Evaluación
Las tres alternativas se analizan bajo siete dimensiones técnicas:
- **Viabilidad y curva de aprendizaje:** Esfuerzo requerido para ser construido y probado por dos personas.
- **Transaccionalidad e integridad ACID:** Facilidad para evitar condiciones de carrera en reservas y entregas.
- **Segregación de roles (RBAC):** Nivel de aislamiento y facilidad para aplicar guardianes de autorización.
- **División de tareas en el equipo:** Capacidad de paralelizar el trabajo entre los dos desarrolladores sin bloquearse.
- **Mantenibilidad y depuración:** Facilidad para rastrear errores y verificar casos de prueba.
- **Despliegue e infraestructura:** Complejidad de los entornos de ejecución necesarios para la demostración.
- **Evolución futura:** Capacidad de admitir nuevas funciones sin requerir reescritura total.

---

## 2. Alternativa 1: Arquitectura Monolítica Modular

### 2.1 Funcionamiento General
Un monolito modular define **cómo se organiza internamente el código del servidor** dentro de un **único proceso y unidad de despliegue**: en lugar de agrupar el sistema por capas técnicas globales, el backend se divide verticalmente en **módulos de dominio independientes** (`Usuarios`, `Inventario`, `Préstamos` e `Incidencias`), cada uno encapsulando sus propios casos de uso, reglas internas y acceso a datos. Esta organización es totalmente compatible con una **interfaz web independiente** (como una SPA que consume endpoints HTTP/JSON) o con vistas web tradicionales, ya que únicamente determina la estructura modular interna del servidor.

```
[ Cliente Web Independiente (Navegador / SPA) ]
                      │ HTTP/HTTPS (JSON)
                      ▼
┌─────────────────────────────────────────────────────────┐
│         UNIDAD BACKEND MONOLÍTICA MODULAR               │
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │     Enrutamiento HTTP y Middlewares RBAC          │  │
│  └──────┬──────────────┬──────────────┬──────────────┘  │
│         │              │              │                 │
│  ┌──────▼──────┐ ┌─────▼──────┐ ┌─────▼──────┐ ┌──────┐ │
│  │   Módulo    │ │   Módulo   │ │   Módulo   │ │Módulo│ │
│  │  Usuarios   │ │ Inventario │ │ Préstamos  │ │Daños │ │
│  │ (Lógica +   │ │ (Lógica +  │ │ (Lógica +  │ │(Lóg.+│ │
│  │   Datos)    │ │   Datos)   │ │   Datos)   │ │Datos)│ │
│  └──────┬──────┘ └─────┬──────┘ └─────┬──────┘ └──┬───┘ │
│         └──────────────┴───────┬──────┴───────────┘     │
│                                │                        │
│                 [ Motor Transversal ACT-SYS ]           │
└────────────────────────────────┼────────────────────────┘
                                 │ Conexión ACID
                                 ▼
                  [ Base de Datos Relacional ]
```

### 2.2 Componentes Principales
1. **Capa de Entrada HTTP y Middlewares RBAC:** Expone los endpoints hacia la interfaz web independiente y verifica sesión y rol antes de delegar al módulo correspondiente.
2. **Módulos de Dominio Verticales:**
   - *Módulo de Usuarios:* Gestión de cuentas, perfiles y credenciales.
   - *Módulo de Inventario:* Catálogo de laboratorios, equipos individuales y bajas lógicas (`RN-07`).
   - *Módulo de Préstamos:* Solicitudes, autorizaciones, entregas y devoluciones.
   - *Módulo de Incidencias:* Reportes de daño en recepción y resolución administrativa.
   Cada módulo agrupa su lógica de negocio y su acceso a datos mediante interfaces internas bien definidas.
3. **Motor Transversal (`ACT-SYS`):** Evalúa en tiempo de consulta el estado dinámico de vencimiento y el bloqueo automático del estudiante (`RN-01`, `RN-08`).
4. **Base de Datos Relacional Única:** Almacenamiento compartido con separación lógica de responsabilidades por módulo y soporte de transacciones ACID.

### 2.3 Comunicación entre Componentes
- **Entre interfaz web y servidor:** Peticiones HTTP/HTTPS (JSON) hacia los endpoints expuestos por el backend monolítico modular.
- **Entre módulos internos:** Llamadas directas en memoria a través de interfaces o fachadas públicas declaradas por cada módulo, evitando que un módulo acceda directamente a los datos privados de otro.
- **Transacciones:** Transacciones locales ACID ejecutadas en la misma base de datos relacional.

### 2.4 Ventajas y Desventajas (Frente a la Arquitectura por Capas)
* **Ventajas:**
  - **Despliegue único y sin latencia de red interna:** Todo el servidor corre en un solo proceso con transacciones ACID directas.
  - **Compatibilidad total con frontend independiente:** Al igual que la arquitectura por capas, puede conectarse a una aplicación web moderna e independiente sin mezclar pantallas con lógica de servidor.
  - **Alta cohesión por funcionalidad:** Todo el código perteneciente a un mismo módulo (por ejemplo, *Incidencias*) reside en una sola carpeta o paquete, facilitando localizar cambios de un dominio específico.
* **Desventajas frente a Cliente-Servidor organizada por capas:**
  - **Mayor exigencia de diseño en fronteras internas:** En LabControl, *Préstamos*, *Inventario* e *Incidencias* participan juntos en las mismas transacciones críticas (p. ej., aprobar reserva o reportar daño en devolución). Si no se diseñan interfaces internas estrictas entre módulos, es muy fácil caer en dependencias circulares o terminar rompiendo el aislamiento modular ("monolito acoplado").
  - **Menor uniformidad transversal en equipos pequeños:** Al agrupar por módulos verticales, las preocupaciones transversales (autorización RBAC, manejo global de errores, coordinación de transacciones multi-módulo) tienden a fragmentarse o duplicarse entre módulos si no se define una infraestructura común sólida.
  - **Menor claridad en la división horizontal del trabajo:** Para dos estudiantes con tiempo limitado, resulta más directo trabajar sobre capas técnicas uniformes (Controladores/RBAC → Servicios → Repositorios/Transacciones) que mantener la disciplina arquitectónica de contratos internos entre módulos.

### 2.5 Complejidad de Implementación
* **Nivel:** **Moderado.**
* **Justificación:** Aunque su despliegue es simple, exige disciplina continua para definir y respetar los límites e interfaces internas entre módulos fuertemente relacionados.

### 2.6 Posibilidades de Crecimiento
* **Muy buena:** Permite evolucionar y extraer módulos específicos a servicios separados en el futuro si llegara a requerirse escalamiento independiente.

### 2.7 Necesidades de Infraestructura
* **Baja:** Un único entorno de ejecución para el backend, un servidor estático (o integrado) para la interfaz web independiente y una instancia de base de datos relacional.


---

## 3. Alternativa 2: Arquitectura Cliente-Servidor Organizada por Capas

### 3.1 Funcionamiento General
Esta arquitectura establece una **separación física y conceptual estricta entre la interfaz de usuario (Cliente Web) y la lógica del sistema (Servidor de Aplicación)**. El cliente es una aplicación web de página única (SPA) o interfaz web reactiva que se ejecuta completamente en el navegador del usuario. El servidor es un servicio desacoplado que expone una **API estructurada en capas de responsabilidad bien definidas** (Presentación/API, Negocio y Acceso a Datos), comunicándose con el cliente mediante intercambio de datos estructurados (JSON).

```
┌─────────────────────────────────────────────────────────┐
│                      CLIENTE WEB                        │
│          (Navegador en Escritorio o Móvil)              │
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │   Vistas Adaptables por Rol (Est/Doc/Enc/Adm)     │  │
│  │   Manejador de Estado y Consumo HTTP (REST)       │  │
│  └─────────────────────────┬─────────────────────────┘  │
└────────────────────────────┼────────────────────────────┘
                             │ HTTP/HTTPS (JSON)
                             │ Autenticación / RBAC Token/Cookie
                             ▼
┌─────────────────────────────────────────────────────────┐
│               SERVIDOR DE APLICACIÓN (API)              │
│                                                         │
│  ┌───────────────────────────────────────────────────┐  │
│  │ CAPA DE ENTRADA / PRESENTACIÓN (API REST)         │  │
│  │   - Enrutadores y Controladores HTTP              │  │
│  │   - Middlewares de Seguridad y RBAC (RNF-01)      │  │
│  │   - Validación de Formato y Entrada               │  │
│  └─────────────────────────┬─────────────────────────┘  │
│                            │ DTOs / Objetos tipados     │
│  ┌─────────────────────────▼─────────────────────────┐  │
│  │ CAPA DE LÓGICA DE NEGOCIO (SERVICIOS)             │  │
│  │   - Servicio de Inventario y Bajas Lógicas        │  │
│  │   - Servicio de Préstamos (Máquina de Estados)    │  │
│  │   - Servicio de Incidencias y Daños               │  │
│  │   - Motor Dinámico de Vencimientos (ACT-SYS)      │  │
│  └─────────────────────────┬─────────────────────────┘  │
│                            │ Entidades de Dominio       │
│  ┌─────────────────────────▼─────────────────────────┐  │
│  │ CAPA DE ACCESO A DATOS (REPOSITORIOS)             │  │
│  │   - Abstracción de Consultas y Persistencia       │  │
│  │   - Control de Transacciones Atómicas (RNF-02)    │  │
│  └─────────────────────────┬─────────────────────────┘  │
└────────────────────────────┼────────────────────────────┘
                             │ SQL / Conexión persistente
                             ▼
               [ Base de Datos Relacional ]
```

### 3.2 Componentes Principales
1. **Cliente Web Adaptable (Frontend):**
   - *Módulo de Vistas por Rol:* Pantallas dedicadas para consulta y solicitud (Estudiante), revisión de solicitudes dirigidas (Docente), ventanilla de entregas y devoluciones rápidas (Encargado), y administración global de catálogo e incidencias (Administrador).
   - *Cliente HTTP y Manejo de Sesión:* Almacena el contexto de sesión autenticada y gestiona las peticiones asíncronas hacia la API.
2. **Capa de Entrada / API y Middlewares RBAC (Servidor):**
   - Recibe peticiones HTTP, valida la autenticidad de la sesión y ejecuta los guardianes de rol (`users:*`, `items:create`, `loans:deliver`, etc.) antes de transferir el control a los controladores.
3. **Capa de Lógica de Negocio (Servicios):**
   - Implementa las reglas del dominio sin depender de detalles de HTTP ni de base de datos.
   - Orquesta la máquina de estados de las solicitudes y préstamos.
   - Ejecuta la regla `ACT-SYS`: cálculo dinámico de préstamos vencidos en tiempo de consulta y evaluación de bloqueo de estudiante (`RN-01`, `RN-08`).
   - Aplica la política de baja lógica de activos (`RN-07`).
4. **Capa de Acceso a Datos / Repositorios:**
   - Encapsula las operaciones sobre el almacenamiento relacional.
   - Garantiza que las operaciones de reserva, entrega y devolución se ejecuten en transacciones atómicas con bloqueo de fila (`FOR UPDATE` o equivalente) para satisfacer `RNF-02`.
5. **Base de Datos Relacional Centralizada:**
   - Garantiza la integridad referencial (`RNF-03`), restricciones de no nulidad, llaves únicas e inmutabilidad de la bitácora histórica (`RNF-05`).

### 3.3 Comunicación entre Componentes
- **Entre Cliente y Servidor:** Peticiones HTTP asíncronas bajo arquitectura REST enviando y recibiendo cargas útiles en formato JSON. La sesión se valida en cada petición mediante credenciales transmitidas en encabezados de autorización o cookies HTTP seguras (`SameSite`, `HttpOnly`).
- **Entre Capas Internas del Servidor:** Comunicación jerárquica y unidireccional: la Capa de Controladores invoca a la Capa de Servicios; la Capa de Servicios invoca a la Capa de Repositorios. Ninguna capa inferior conoce detalles de la capa superior.
- **Entre Repositorios y Base de Datos:** Conexión relacional estándar con soporte para transacciones ACID coordinadas.


### 3.4 Ventajas y Desventajas
* **Ventajas:**
  - **División de responsabilidades idónea para dos desarrolladores:** Permite acordar de antemano el contrato de la API (endpoints, parámetros y respuestas JSON) para que un desarrollador se concentre en la interfaz adaptable y el otro en la lógica de negocio, seguridad y persistencia; o bien dividirse módulos completos de forma vertical.
  - **Experiencia de usuario óptima (`RNF-06`):** La ventanilla del Encargado y las consultas del Estudiante se benefician de una interfaz reactiva sin recargas completas de pantalla.
  - **Seguridad RBAC robusta (`RNF-01`):** La API actúa como una barrera estricta e independiente; ninguna regla de autorización depende de la interfaz visual.
  - **Garantía de integridad y concurrencia (`RNF-02`, `RNF-03`):** Al contar con una sola base de datos relacional, el control de concurrencia para evitar doble asignación de equipos se resuelve de manera limpia mediante transacciones ACID nativas.
  - **Alta testeabilidad:** La capa de negocio puede probarse de forma aislada, y la API puede validarse mediante herramientas de prueba de rutas y peticiones automatizadas.
* **Desventajas:**
  - Mayor configuración inicial que el monolito (configuración de CORS, serialización de datos y manejo de estados en frontend).
  - Necesidad de mantener la consistencia entre los tipos de datos del frontend y los contratos del backend.

### 3.5 Complejidad de Implementación
* **Nivel:** **Moderado.**
* **Justificación:** Es un patrón sumamente estandarizado, con amplia documentación y soporte. El contrato de API claro reduce la fricción entre los dos desarrolladores y acelera la integración.

### 3.6 Posibilidades de Crecimiento
* **Excelente:** El backend puede servir a futuros clientes (como una aplicación móvil nativa institucional si se requiriera a largo plazo) sin alterar una sola línea de la lógica de negocio ni de la base de datos. Las capas internas permiten sustituir componentes de persistencia o incorporar servicios externos con mínimo impacto.

### 3.7 Necesidades de Infraestructura
* **Baja a moderada:** Puede desplegarse en dos servicios ligeros (un servidor de archivos estáticos para el frontend y un entorno de ejecución para la API) o consolidarse en un único servidor web con proxy inverso que atienda tanto el cliente como la API. Requiere una única instancia de base de datos relacional.


---

## 4. Alternativa 3: Arquitectura Basada en Microservicios

### 4.1 Funcionamiento General
En este enfoque, el sistema se descompone en un conjunto de **servicios autónomos, desacoplados y desplegados de manera independiente**, donde cada servicio es dueño de su propio modelo de datos y lógica de dominio. Las peticiones externas son recibidas por una Puerta de Enlace (API Gateway) que enruta el tráfico hacia los servicios específicos, los cuales se comunican entre sí mediante llamadas síncronas (HTTP/gRPC) o mensajería asíncrona a través de un bus de eventos.

```
┌─────────────────────────────────────────────────────────┐
│                      CLIENTE WEB                        │
└────────────────────────────┬────────────────────────────┘
                             │ HTTP / JSON
                             ▼
┌─────────────────────────────────────────────────────────┐
│                    API GATEWAY                          │
│        (Enrutamiento, Autenticación y RBAC Global)      │
└────────────┬───────────────┼───────────────┬────────────┘
             │ HTTP/gRPC     │ HTTP/gRPC     │ HTTP/gRPC
             ▼               ▼               ▼
┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│  SERVICIO DE   │  │  SERVICIO DE   │  │  SERVICIO DE   │
│   USUARIOS     │  │   INVENTARIO   │  │  PRÉSTAMOS     │
│   Y ACCESO     │  │   Y EQUIPOS    │  │  Y SOLICITUDES │
└───────┬────────┘  └───────┬────────┘  └───────┬────────┘
        │                   │                   │
        ▼                   ▼                   ▼
  [ BD Usuarios ]     [ BD Inventario ]   [ BD Préstamos ]
             ▲               ▲                   ▲
             │               │                   │
             └───────────────┼───────────────────┘
                             ▼
              [ Bus de Eventos / Mensajería ]
```

### 4.2 Componentes Principales
1. **API Gateway / Proxy Inverso:** Punto único de entrada; valida tokens de sesión, aplica rate limiting y distribuye las peticiones hacia los microservicios correspondientes.
2. **Servicio de Usuarios y Autenticación:** Gestiona credenciales, roles institucionales y perfiles con su propia base de datos de usuarios.
3. **Servicio de Catálogo de Inventario:** Gestiona el estado de equipos individuales (`Disponible`, `En Mantenimiento`, `Dado de Baja`) y su base de datos de activos.
4. **Servicio de Préstamos y Solicitudes:** Administra el ciclo de vida del préstamo, el cálculo dinámico de vencimientos y las relaciones de custodia.
5. **Servicio de Incidencias y Daños:** Gestiona los reportes generados en ventanilla y su resolución administrativa.
6. **Infraestructura de Mensajería / Bus de Eventos:** Coordina la consistencia eventual entre servicios (por ejemplo, notificar al servicio de inventario que un préstamo fue devuelto para cambiar el equipo a `Disponible`).

### 4.3 Comunicación entre Componentes
- **Externa:** Protocolo HTTP/HTTPS contra el API Gateway.
- **Interna síncrona:** Invocaciones remotas vía HTTP REST o gRPC entre microservicios.
- **Interna asíncrona:** Publicación y suscripción de eventos de dominio a través de un intermediario de mensajes (Message Broker).
- **Consistencia de datos:** Requiere implementar patrones de transacciones distribuidas (como el patrón Saga) para coordinar cambios de estado entre el servicio de inventario y el servicio de préstamos.

### 4.4 Ventajas y Desventajas
* **Ventajas:**
  - Aislamiento de fallos: la caída de un servicio secundario no detiene por completo a los demás.
  - Escalabilidad granular independiente para componentes de alta demanda.
  - Posibilidad de emplear tecnologías distintas por cada servicio.
* **Desventajas:**
  - **Sobreingeniería extrema para el alcance de LabControl:** Introduce una complejidad accidental desproporcionada para las necesidades reales del proyecto académico.
  - **Quiebre de la atomicidad relacional (`RNF-02`, `RNF-03`):** Resolver la concurrencia entre dos docentes aprobando el mismo equipo cuando el inventario y las solicitudes residen en servicios separados requiere bloqueos distribuidos o compensaciones asíncronas complejas, multiplicando el riesgo de condiciones de carrera e inconsistencias.
  - **Dificultad de consulta y trazabilidad (`RF-15`, `RNF-05`):** Construir historiales combinados (equipo, estudiante, docente y encargado) obliga a implementar agregadores de datos o duplicación de información entre bases de datos.
  - **Altísima sobrecarga operativa para dos desarrolladores:** Configuración de múltiples repositorios o monorepo complejo, contenedores, orquestación, redes virtuales y observabilidad distribuida.

### 4.5 Complejidad de Implementación
* **Nivel:** **Muy Alto.**
* **Justificación:** Inviable y de altísimo riesgo para un equipo de dos estudiantes con tiempo restringido. El tiempo disponible se consumiría configurando infraestructura de red y sincronización en lugar de completar las reglas de negocio esenciales.

### 4.6 Posibilidades de Crecimiento
* Ilimitada a nivel teórico en entornos empresariales de gran escala, pero completamente innecesaria para un sistema acotado a laboratorios de una única institución universitaria.

### 4.7 Necesidades de Infraestructura
* **Muy alta:** Múltiples entornos de ejecución en contenedores, servidor de mensajería, múltiples bases de datos independientes, herramientas de traza y monitorización distribuida, demandando considerables recursos computacionales.


---

## 5. Cuadro Comparativo de Alternativas

A continuación se resume la evaluación técnica de las tres alternativas frente a las necesidades reales de LabControl:

| Criterio de Evaluación | Alternativa 1: Monolito Modular | Alternativa 2: Cliente-Servidor en Capas | Alternativa 3: Microservicios |
| :--- | :---: | :---: | :---: |
| **Viabilidad para 2 desarrolladores** | Alta (exige cuidar límites internos) | **Óptima** | Muy Baja (Riesgo Crítico) |
| **Tiempo de desarrollo y entrega** | Rápido | **Balanceado y Predecible** | Excesivamente Lento |
| **Control de concurrencia y ACID (`RNF-02`)** | Nativo (Transacción local) | **Nativo (Transacción local en BD)** | Complejo (Sagas / Eventual) |
| **Integridad referencial y datos (`RNF-03`)** | Total (Llaves foráneas) | **Total (Llaves foráneas centralizadas)** | Rota / Descentralizada |
| **Verificación estricta de RBAC (`RNF-01`)** | En servidor (por módulo o filtro) | **Centralizada en Capa API del servidor** | En Gateway y por servicio |
| **División de tareas en el equipo** | Buena (Frontend / Backend o por módulo) | **Óptima (Frontend / Backend por capas)** | Compleja (Muchos servicios) |
| **Usabilidad web adaptable (`RNF-06`)** | Alta (admite frontend independiente) | **Excelente (Interfaz reactiva/SPA)** | Excelente |
| **Complejidad de diseño interno** | Moderada (fronteras entre módulos) | **Baja (capas técnicas estándar)** | Muy Alta (distribuida) |
| **Infraestructura requerida** | Ligera (1 runtime + 1 BD) | **Ligera (1 runtime + 1 BD)** | Pesada (Contenedores + Broker) |

---

## 6. Arquitectura Recomendada y Justificación Técnica

### 6.1 Elección Arquitectónica
Se recomienda de manera definitiva la **Alternativa 2: Arquitectura Cliente-Servidor Organizada por Capas**, implementada mediante:
- Un **Cliente Web Adaptable** enfocado en la experiencia de usuario según los cuatro roles.
- Un **Servidor de Aplicación desacoplado con API REST organizada internamente en tres capas lógicas** (Entrada/Controladores con RBAC, Lógica de Negocio con Motor de Reglas, y Acceso a Datos con Repositorios).
- Una **Base de Datos Relacional Centralizada Única** con soporte estricto de transacciones ACID e integridad referencial.

### 6.2 Justificación Detallada para el Equipo de Dos Desarrolladores

1. **Paralelización efectiva del trabajo:**
   Al formalizar los contratos de la API REST (rutas, parámetros y estructuras JSON esperadas) al inicio, los dos desarrolladores pueden trabajar con alta autonomía sin bloquearse:
   - **Desarrollador 1:** Construcción del Cliente Web Adaptable, diseño de las interfaces por rol (pantallas de solicitud del Estudiante, aprobación del Docente, ventanilla operativa del Encargado y consola del Administrador) y consumo asíncrono de los servicios.
   - **Desarrollador 2:** Construcción del Servidor de Aplicación, implementación de middlewares de seguridad RBAC (`RNF-01`), servicios de negocio con transacciones atómicas (`RNF-02`), máquina de estados de préstamos, cálculo de vencimientos (`ACT-SYS`) y capa de persistencia.

2. **Garantía absoluta de los requerimientos críticos de consistencia:**
   - La concurrencia en la aprobación de equipos (`RSK-02`, `RNF-02`) se soluciona de forma limpia y confiable mediante transacciones con bloqueo a nivel de registro (`SELECT ... FOR UPDATE` o nivel de aislamiento serializable) ejecutadas por la capa de persistencia en una única base de datos.
   - La regla de baja lógica (`RN-07`) y la inmutabilidad de la bitácora (`RNF-05`) se hacen cumplir de manera natural mediante restricciones de integridad referencial foráneas en el motor relacional.

3. **Cumplimiento estricto de la regla de bloqueo dinámico (`RN-01`, `RN-08`):**
   El cálculo dinámico de préstamos vencidos en tiempo de consulta (`fecha_compromiso < NOW()`) se ejecuta en la capa de servicios de la API, alimentando automáticamente la regla de bloqueo sin requerir demonios en segundo plano, cron jobs ni banderas booleanas manuales que puedan desincronizarse.

4. **Descarte fundado de las otras alternativas:**
   - Aunque el *Monolito Modular* también puede conectarse sin problema a una interfaz web independiente, organiza el servidor verticalmente en módulos de dominio que en LabControl comparten constantemente las mismas transacciones (`Préstamos`, `Inventario` e `Incidencias`). Mantener fronteras estrictas e interfaces internas entre esos módulos sin caer en acoplamientos circulares añade complejidad de diseño innecesaria para un proyecto de tiempo acotado, mientras que la organización **por capas horizontales** centraliza de forma más directa los permisos RBAC (`RNF-01`) y las transacciones ACID (`RNF-02`).
   - Se descarta la *Arquitectura de Microservicios* por constituir una sobreingeniería injustificada para el alcance del proyecto, que introduciría semanas de trabajo accesorio en configuración de red, orquestación y transacciones distribuidas, poniendo en riesgo la entrega exitosa del sistema.



### 6.3 Diagrama de la Arquitectura Recomendada (Mermaid)

El siguiente diagrama detalla la interacción entre actores, el cliente web adaptable, las capas del servidor de aplicación y la base de datos relacional:

```mermaid
graph TB
    subgraph ACTORES ["Actores del Sistema"]
        ACT04["ACT-04: Estudiante<br>(Móvil / Escritorio)"]
        ACT03["ACT-03: Docente<br>(Escritorio)"]
        ACT02["ACT-02: Encargado Lab<br>(Ventanilla Escritorio)"]
        ACT01["ACT-01: Administrador<br>(Consola Escritorio)"]
    end

    subgraph CLIENTE ["Capa de Presentación: Cliente Web Adaptable (SPA)"]
        UI_AUTH["Módulo de Autenticación y Perfil"]
        UI_EST["Vistas de Estudiante<br>- Catálogo de Disponibilidad<br>- Solicitud con Fecha Compromiso<br>- Historial y Bloqueos Propios"]
        UI_DOC["Vistas de Docente<br>- Solicitudes Dirigidas<br>- Aprobación / Rechazo con Motivo"]
        UI_ENC["Vistas de Encargado<br>- Solicitudes Aprobadas por Lab<br>- Entrega Física con Notas<br>- Devolución Física y Reporte Daño<br>- Cancelación por No Reclamo"]
        UI_ADM["Vistas de Administrador<br>- Catálogo Equipos y Bajas Lógicas<br>- Gestión de Usuarios y Roles<br>- Resolución y Cierre de Incidencias<br>- Historial Global Transversal"]
        HTTP_CLIENT["Cliente HTTP / Manejador de Sesión API"]
    end

    ACT04 --> UI_EST
    ACT03 --> UI_DOC
    ACT02 --> UI_ENC
    ACT01 --> UI_ADM
    ACT04 & ACT03 & ACT02 & ACT01 --> UI_AUTH

    UI_EST & UI_DOC & UI_ENC & UI_ADM & UI_AUTH --> HTTP_CLIENT

    HTTP_CLIENT == "Peticiones HTTP/HTTPS (REST JSON)<br>Credencial de Sesión Segura" ==> API_ENTRY

    subgraph SERVIDOR ["Servidor de Aplicación (Backend Organizado por Capas)"]
        
        subgraph CAPA_API ["1. Capa de Entrada / Controladores y Seguridad"]
            API_ENTRY["Enrutador Principal API"]
            CTRL_LOGIN["Controlador Inicio de Sesión<br>(Ruta Pública / Sin sesión previa)"]
            MW_AUTH["Middleware de Autenticación"]
            MW_RBAC["Middleware de Autorización RBAC<br>(Valida permisos estrictos por Rol: RNF-01)"]
            CTRL_USERS["Controlador Gestión de Usuarios"]
            CTRL_ITEMS["Controlador Inventario"]
            CTRL_LOANS["Controlador Solicitudes / Préstamos"]
            CTRL_INC["Controlador Incidencias"]
        end

        API_ENTRY -- "Acceso Público (Login)" --> CTRL_LOGIN
        API_ENTRY -- "Rutas Protegidas" --> MW_AUTH --> MW_RBAC
        MW_RBAC --> CTRL_USERS
        MW_RBAC --> CTRL_ITEMS
        MW_RBAC --> CTRL_LOANS
        MW_RBAC --> CTRL_INC

        subgraph CAPA_NEGOCIO ["2. Capa de Lógica de Negocio y Dominio"]
            SRV_AUTH["Servicio de Usuarios y Sesiones"]
            SRV_ITEMS["Servicio de Catálogo e Inventario<br>(Baja lógica RN-07, cambios administrativos)"]
            SRV_LOANS["Servicio de Préstamos y Solicitudes<br>(Máquina de estados finita)"]
            SRV_INC["Servicio de Incidencias<br>(Reportes en recepción y cierres)"]
            SRV_RULES["Motor de Reglas ACT-SYS<br>- Cálculo Dinámico Vencimientos (RN-08)<br>- Evaluación de Bloqueo Estudiante (RN-01)<br>- Validación de Exclusividad de Equipos (RN-02)"]
        end

        CTRL_LOGIN --> SRV_AUTH
        CTRL_USERS --> SRV_AUTH
        CTRL_ITEMS --> SRV_ITEMS
        CTRL_LOANS --> SRV_LOANS
        CTRL_INC --> SRV_INC

        SRV_LOANS --> SRV_RULES
        SRV_INC --> SRV_ITEMS
        SRV_LOANS --> SRV_ITEMS

        subgraph CAPA_DATOS ["3. Capa de Acceso a Datos / Repositorios"]
            REPO_USERS["Repositorio Usuarios"]
            REPO_ITEMS["Repositorio Equipos y Labs"]
            REPO_LOANS["Repositorio Préstamos y Solicitudes"]
            REPO_INC["Repositorio Incidencias"]
            TX_MGR["Manejador de Transacciones Atómicas<br>(Aislamiento y Bloqueo de Concurrencia RNF-02)"]
        end

        SRV_AUTH --> REPO_USERS
        SRV_ITEMS --> REPO_ITEMS
        SRV_LOANS --> REPO_LOANS
        SRV_INC --> REPO_INC

        SRV_LOANS -. "Control Transaccional<br>en Aprobación, Entrega y Devolución" .-> TX_MGR
        SRV_INC -. "Control Transaccional<br>en Reporte y Cierre de Daños" .-> TX_MGR
        TX_MGR --> REPO_LOANS
        TX_MGR --> REPO_ITEMS
        TX_MGR --> REPO_INC
    end

    subgraph ALMACENAMIENTO ["Capa de Persistencia Relacional"]
        DB[("Base de Datos Relacional Única<br>- Integridad Referencial RNF-03<br>- Llaves foráneas y unicidad<br>- Trazabilidad inmutable RNF-05")]
    end

    REPO_USERS & REPO_ITEMS & REPO_LOANS & REPO_INC & TX_MGR == "Conexión SQL / Transacciones ACID" ==> DB
```

---

## 7. Lineamientos para la Fase 4 (Evaluación y Selección del Stack Tecnológico)

Una vez aprobada esta propuesta arquitectónica, en la **Fase 4** nos enfocaremos **únicamente en evaluar y seleccionar las tecnologías concretas** con las que construiremos el proyecto (lenguaje y entorno de ejecución del servidor, framework para la API, biblioteca o framework para la interfaz web y motor de base de datos relacional), considerando la curva de aprendizaje para dos estudiantes y el tiempo disponible. El diseño detallado de la base de datos y la definición de rutas específicas quedarán para etapas posteriores.

---

## 8. Registro de Decisión Arquitectónica del Equipo

Como equipo de desarrollo (dos integrantes), dejamos asentada nuestra decisión arquitectónica formal para LabControl:

* **Arquitectura aceptada — Cliente-Servidor organizada por capas:** Se adopta esta alternativa porque, al ser dos integrantes, nos permite dividir claramente el trabajo entre la parte visual (cliente web) y el servidor (API organizada por capas); nos facilita centralizar la validación de todos los permisos (`RBAC`) en un solo lugar del servidor; y nos permite operar sobre una única base de datos relacional para garantizar atomicidad y evitar que un mismo equipo se asigne dos veces al mismo tiempo.
* **Arquitectura rechazada — Microservicios:** Se descarta porque dividir el sistema en varios programas independientes obligaría a resolver cómo se comunican entre sí y cómo mantener sus datos sincronizados de manera consistente, agregando demasiado trabajo técnico innecesario para el alcance definido y el tiempo limitado con el que contamos.

---

## Estado del Documento

Propuesta arquitectónica corregida y fundamentada en la línea base de requerimientos (`ANALISIS_PROBLEMA.md`) y la matriz de actores (`matriz_actores.md`).

**Documento guardado exclusivamente en `docs/PROPUESTA_ARQUITECTURA.md`. En espera de revisión y aprobación del equipo para avanzar a la Fase 4.**
