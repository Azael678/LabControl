# Propuesta y Selección del Stack Tecnológico — LabControl

**Proyecto:** LabControl — Sistema Web de Gestión de Inventario y Préstamo de Equipos en Laboratorios Universitarios  
**Fase:** Fase 4 — Evaluación y Selección del Stack Tecnológico  
**Documentos base de referencia:**  
- `docs/ANALISIS_PROBLEMA.md` (Línea base del problema, requerimientos y reglas de negocio)  
- `docs/matriz_actores.md` (RBAC, permisos por módulo y resolución de conflictos)  
- `docs/PROPUESTA_ARQUITECTURA.md` (Arquitectura cliente-servidor organizada por capas)

---

## 1. Introducción y Criterios de Selección

El objetivo de este documento es evaluar y seleccionar el conjunto de herramientas, lenguajes, frameworks y motores de almacenamiento que conformarán el **stack tecnológico** para el desarrollo de **LabControl**, con base en la arquitectura cliente-servidor organizada por capas previamente aprobada.

### 1.1 Restricciones Críticas del Proyecto
Para que la elección tecnológica sea viable y efectiva, debe alinearse estrictamente con las condiciones reales del proyecto:
1. **Equipo de desarrollo:** Exactamente **dos estudiantes** con **tiempo limitado** para construir, probar y demostrar el sistema funcionando.
2. **Segregación estricta de 4 roles (`RNF-01`):** Validación inmutable en el backend para Administrador (`ACT-01`), Encargado (`ACT-02`), Docente (`ACT-03`) y Estudiante (`ACT-04`).
3. **Control de concurrencia y atomicidad (`RNF-02`):** Prevenir doble asignación en aprobaciones simultáneas de un mismo equipo individual mediante transacciones atómicas con aislamiento sobre la base de datos.
4. **Integridad referencial y datos históricos (`RNF-03`, `RNF-05`, `RN-07`):** Llaves foráneas obligatorias, inmutabilidad de la bitácora y soporte nativo de baja lógica (`Dado de Baja`).
5. **Cálculo dinámico en servidor (`RN-01`, `RN-08`, `ACT-SYS`):** Evaluación de préstamos vencidos y bloqueo automático en tiempo de consulta.
6. **Usabilidad web adaptable (`RNF-06`):** Interfaz fluida, legible en navegadores de escritorio (ventanilla) y móviles (estudiantes) sin aplicaciones nativas.
7. **Exclusiones estrictas:** Sin pasarelas de pago, sin hardware RFID, sin servicios de correo SMTP y sin inventario por lotes.

### 1.2 Criterios de Evaluación Técnica
Cada tecnología se analiza bajo cinco criterios específicos:
- **Curva de aprendizaje y productividad para dos estudiantes:** Facilidad para configurar el entorno, rapidez en la iteración y disponibilidad de documentación clara.
- **Soporte nativo para la arquitectura en capas y RBAC:** Facilidad para implementar enrutadores, middlewares/interceptores de autorización y servicios de dominio desacoplados.
- **Soporte transaccional ACID y control de concurrencia:** Robustez para ejecutar operaciones atómicas y bloqueos de fila (`SELECT ... FOR UPDATE`).
- **Homogeneidad del ecosistema:** Reducción de la sobrecarga cognitiva al compartir lenguaje o convenciones entre frontend y backend.
- **Simplicidad de despliegue y consumo de recursos:** Facilidad para ejecutar y demostrar el entorno de desarrollo y pruebas en equipos locales convencionales.

---

## 2. Evaluación de Tecnologías por Capa

### 2.1 Backend (Servidor de Aplicación y API REST)

#### Opción A: Node.js con Express (con TypeScript)
* **Función:** Entorno de ejecución ligero para construir el servidor web y la API REST de LabControl, organizando manualmente la aplicación en las tres capas aprobadas (Enrutadores/Middlewares RBAC → Servicios de Dominio → Repositorios).
* **Ventajas:**
  - Curva de aprendizaje muy baja y configuración mínima, permitiendo tener el servidor operativo desde el primer día.
  - Control explícito y transparente del flujo de petición mediante middlewares encadenados, ideal para implementar `MW_AUTH` y `MW_RBAC` (`RNF-01`) y manejar errores HTTP controlados (`RNF-04`).
  - Al utilizar JavaScript/TypeScript, comparte el mismo lenguaje que el frontend, facilitando que cualquiera de los dos estudiantes colabore en ambas partes del proyecto.
* **Desventajas:**
  - No impone una estructura de carpetas ni inyección de dependencias obligatoria de fábrica; el equipo debe respetar disciplinadamente la separación por capas.
  - No valida automáticamente los datos del cuerpo de la petición; se debe integrar una biblioteca externa para revisar que la información entrante cumpla el formato esperado.
* **Justificación frente a nuestras necesidades:** Es la opción más pragmática para dos desarrolladores con tiempo limitado. Permite implementar con claridad las rutas públicas (login), los guardianes de los 4 roles, el motor dinámico `ACT-SYS` y las transacciones atómicas sin la sobrecarga de configuración de frameworks más pesados.

##### Herramienta para validar los datos que llegan: Zod
Para cumplir `RNF-04` (devolver errores claros sin que el servidor falle), se integrará **Zod** como middleware de validación de esquemas en Express. Antes de que un controlador procese una petición, Zod revisará que `req.body`, `req.params` y `req.query` coincidan con el esquema definido (por ejemplo, que `fechaCompromiso` sea una fecha válida, que `motivoAcademico` no esté vacío y que los identificadores tengan el formato esperado). Si la validación falla, el servidor responde inmediatamente con `400 Bad Request` y detalla los campos erróneos, sin ejecutar lógica de negocio ni tocar la base de datos.

#### Opción B: Node.js con NestJS
* **Función:** Framework progresivo para Node.js basado en TypeScript que impone una arquitectura modular con decoradores, inyección de dependencias, controladores, servicios y *Guards* integrados.
* **Ventajas:**
  - Estructura altamente estandarizada y soporte nativo de *Guards* e interceptores que encajan bien con la validación RBAC (`RNF-01`) y el manejo de excepciones (`RNF-04`).
  - Tipado estricto con TypeScript de extremo a extremo.
* **Desventajas:**
  - Curva de aprendizaje más pronunciada: exige dominar decoradores, módulos de Nest, ciclos de vida, inyección de dependencias y patrones avanzados, lo que ralentiza el arranque inicial si el equipo no tiene experiencia previa con él.
  - Mayor cantidad de código repetitivo (*boilerplate*) para un MVP de alcance acotado.
* **Justificación frente a nuestras necesidades:** Aunque ofrece buena estructura, su complejidad conceptual inicial resta tiempo valioso de desarrollo frente a Express, sin aportar ventajas funcionales que Express + TypeScript no pueda cubrir mediante una organización limpia de carpetas por capas.

#### Opción C: Spring Boot (Java)
* **Función:** Framework empresarial robusto basado en la máquina virtual de Java (JVM) para construir aplicaciones web y APIs REST con fuerte tipado e inversión de control.
* **Ventajas:**
  - Ecosistema maduro con soporte integrado para seguridad (Spring Security), validación y transacciones declarativas (`@Transactional`) para `RNF-02`.
  - Alto rendimiento y solidez en entornos empresariales de gran escala.
* **Desventajas:**
  - Introduce heterogeneidad tecnológica: obliga a dominar Java/Spring Boot en backend y JavaScript/TypeScript en frontend, aumentando la fricción de cambio de contexto entre los dos estudiantes.
  - Curva de configuración de Spring Security con JWT considerablemente más compleja y propensa a errores de configuración para equipos pequeños con tiempo limitado.
  - Mayor consumo de memoria RAM y tiempos de compilación/arranque más lentos durante el desarrollo y la demostración en contenedores locales.
* **Justificación frente a nuestras necesidades:** Se descarta porque añade complejidad de configuración (especialmente en seguridad JWT y filtros) y rompe la homogeneidad de lenguaje, elevando el riesgo de retrasos en la entrega académica.

> **Selección Backend:** **Node.js con Express (usando TypeScript)** por su equilibrio óptimo entre rapidez de desarrollo, simplicidad para implementar capas y middlewares RBAC, y compatibilidad directa con el ecosistema del frontend.


---

### 2.2 Persistencia (Motor de Base de Datos Relacional)

Se evalúan dos motores de base de datos relacionales: **MySQL** y **PostgreSQL**.

#### Opción A: MySQL (Motor InnoDB)
* **Función:** Sistema de gestión de base de datos relacional de código abierto para el almacenamiento persistente del catálogo de inventario, usuarios, solicitudes, préstamos e incidencias.
* **Ventajas:**
  - Ampliamente extendido, de fácil instalación y muy bajo consumo de recursos de memoria en desarrollo local.
  - Soporte de transacciones ACID y restricciones relacionales básicas mediante el motor InnoDB.
* **Desventajas:**
  - No ofrece índices parciales (`WHERE` parcial en un índice único), lo que impide declarar desde la base de datos que un mismo equipo no pueda tener más de una solicitud aprobada o préstamo activo al mismo tiempo.
  - Menor rigurosidad en ciertas restricciones de verificación (`CHECK`) frente a PostgreSQL.
* **Justificación de uso:** Es una opción funcional, pero carece de índices parciales, una característica clave para blindar `RNF-02` y `RN-02` directamente desde el motor de base de datos.

#### Opción B: PostgreSQL
* **Función:** Sistema de gestión de base de datos relacional orientada a objetos de nivel empresarial, reconocido por su estricto cumplimiento de estándares SQL y propiedades ACID.
* **Ventajas:**
  - Cumplimiento ACID estricto y control de concurrencia multiversión (MVCC) altamente eficiente.
  - Soporte impecable para transacciones atómicas con aislamiento de filas explícito (`SELECT ... FOR UPDATE`), garantizando que ante peticiones simultáneas de aprobación sobre un mismo equipo individual, una transacción obtenga el bloqueo y la otra falle de forma limpia (`RNF-02`).
  - **Índices parciales únicos:** Permite declarar un índice único sobre la tabla de préstamos o solicitudes con una condición `WHERE` (por ejemplo, `WHERE estado IN ('Aprobada', 'En Préstamo')`), de modo que la propia base de datos rechace cualquier intento de registrar dos aprobaciones o préstamos activos simultáneos para un mismo equipo individual (`RNF-02`, `RN-02`). MySQL no ofrece esta capacidad de forma equivalente.
  - Restricciones de integridad referencial (`FOREIGN KEY`, `UNIQUE`, `NOT NULL`, `CHECK`) estrictas (`RNF-03`), garantizando la preservación de la baja lógica (`RN-07`) e inmutabilidad de la bitácora histórica (`RNF-05`).
* **Desventajas:**
  - Consumo de memoria RAM ligeramente superior a MySQL en reposo, perfectamente asumible por cualquier equipo de desarrollo moderno.
* **Justificación de uso:** **Es la opción seleccionada.** Su fiabilidad en propiedades ACID, aislamiento transaccional y capacidad de definir reglas de unicidad parcial desde la base de datos asegura el cumplimiento sin fisuras de las reglas `RNF-02`, `RNF-03` y `RN-02`.

> **Decisión Persistencia:** **PostgreSQL**.

---

### 2.3 ORM / Capa de Acceso a Datos

Se evalúan dos alternativas de acceso a datos: **Prisma ORM** y **Spring Data JPA**.

#### Opción A: Prisma ORM (para Node.js / TypeScript)
* **Función:** ORM moderno para Node.js y TypeScript que modela el dominio mediante un esquema declarativo (`schema.prisma`) y genera un cliente fuertemente tipado.
* **Ventajas:**
  - Tipado estricto automático de extremo a extremo en TypeScript: los cambios en el esquema actualizan inmediatamente la autocompletación y validación de tipos en todo el código.
  - Manejo explícito de transacciones atómicas mediante `prisma.$transaction(...)`, facilitando encerrar en un único bloque la lectura de disponibilidad, el cambio a estado `Reservado` y la actualización del estado de la solicitud (`RNF-02`).
  - Sistema de migraciones declarativo (`prisma migrate`) que asegura que la base de datos de ambos desarrolladores permanezca sincronizada de forma idéntica.
* **Desventajas:**
  - Menor flexibilidad en consultas SQL hipercomplejas personalizadas frente a escribir SQL manual (suficientemente potente para el dominio relacional de LabControl).
  - **No bloquea filas automáticamente:** Agrupar operaciones dentro de `prisma.$transaction` garantiza atomicidad (todo o nada), pero por sí solo no impide que otra transacción lea y modifique el mismo equipo concurrentemente.
* **Justificación de uso:** **Es la opción seleccionada.** Elimina errores tipográficos en tiempo de ejecución, acelera la colaboración entre los dos estudiantes y permite ejecutar transacciones atómicas necesarias para `RNF-02`.

##### Mecanismo exacto para evitar doble aprobación con Prisma y PostgreSQL
Dentro de una transacción de Prisma contra PostgreSQL, se ejecutará un bloqueo de fila explícito mediante SQL raw (`prisma.$queryRaw\`SELECT ... FROM "Equipo" WHERE id = ${id} FOR UPDATE\``) antes de validar que el equipo esté `Disponible`. Este bloqueo se mantiene hasta que la transacción confirme o revierta. Si dos docentes intentan aprobar solicitudes distintas para el mismo equipo al mismo instante, la primera transacción obtiene el bloqueo; la segunda espera o falla, y al leer el estado ya no encuentra el equipo disponible, por lo que su operación se rechaza con un error controlado (`409 Conflict`). Así se cumple `RNF-02`.

#### Opción B: Spring Data JPA / Hibernate (para Java)
* **Función:** Abstracción de persistencia estándar del ecosistema Java basada en el patrón Repositorio y JPA.
* **Ventajas:**
  - Integración nativa con Spring Boot y mapeo mediante anotaciones `@Entity`.
* **Desventajas:**
  - Incompatible con el entorno Node.js/TypeScript.
  - Comportamientos complejos como el problema de consultas N+1, gestión opaca de la memoria caché y excepciones por carga tardía (*lazy loading*), lo que incrementa el tiempo de depuración.
* **Justificación de uso:** Se descarta automáticamente al seleccionar Node.js con Express para el servidor.

> **Decisión ORM:** **Prisma ORM**.

---

### 2.4 Frontend (Interfaz de Usuario y Cliente Web Adaptable)

Se evalúan tres alternativas para el cliente web: **React (con Vite y TypeScript)**, **Vue.js** y **HTML5/CSS3/JavaScript Vainilla**.

#### Opción A: React (con Vite y TypeScript)
* **Función:** Biblioteca de componentes para construir una interfaz de usuario reactiva de página única (SPA), adaptable a dispositivos móviles y escritorios (`RNF-06`).
* **Ventajas:**
  - Arquitectura basada en componentes reutilizables (tablas de inventario, modales de validación, tarjetas de préstamo, barras de navegación específicas por rol).
  - Herramienta de compilación rápida (Vite) con recarga en tiempo real (*Hot Module Replacement*).
  - Integración nativa con TypeScript: permite compartir las interfaces y DTOs de la API REST directamente en las llamadas HTTP del cliente.
  - Gran ecosistema de bibliotecas para enrutamiento (React Router) y estilización adaptable (Tailwind CSS).
* **Desventajas:**
  - Exige una adecuada gestión de estado para almacenar el token JWT y el contexto del usuario autenticado.
* **Justificación de uso:** **Es la opción seleccionada.** Ofrece la agilidad requerida para que un desarrollador construya rápidamente las pantallas dedicadas a los 4 roles (`ACT-01` a `ACT-04`) con diseño adaptable, sintonizando los tipos con el backend.

#### Opción B: Vue.js
* **Función:** Framework progresivo para la construcción de interfaces web reactivas.
* **Ventajas:**
  - Curva de aprendizaje muy suave y sintaxis de plantilla intuitiva (`template`, `script`, `style`).
  - Reactividad nativa mediante `ref` y `reactive`.
  - Soporte excelente para TypeScript desde Vue 3 (Composition API con `<script setup>` y tipado estricto en `defineProps` / `defineEmits`).
* **Desventajas:**
  - Ecosistema de librerías de componentes para dashboards y tablas algo menor que el de React, lo que puede requerir más desarrollo manual para pantallas complejas del Administrador y del Encargado.
* **Justificación de uso:** Es una alternativa totalmente válida hoy en día; el argumento previo sobre deficiencias en TypeScript ya no es cierto con Vue 3. Se descarta solo porque React ofrece un ecosistema ligeramente más maduro de componentes de interfaz (tablas con paginación, modales, datepickers) que acelera la construcción de las cuatro vistas por rol dentro del tiempo limitado del proyecto.

#### Opción C: HTML5 / CSS3 / JavaScript Vainilla (sin framework)
* **Función:** Desarrollo frontend mediante plantillas HTML estáticas o renderizado básico del lado del servidor con scripts JS tradicionales.
* **Ventajas:** Cero dependencias externas.
* **Desventajas:**
  - Manipulación manual del DOM tediosa y propensa a errores para interfaces dinámicas (ventanilla del Encargado, listados de disponibilidad).
  - Dificultad para construir una SPA reactiva adaptable con vistas diferenciadas por rol (`RNF-06`).
* **Justificación de uso:** Se descarta por entorpecer la productividad y limitar la usabilidad de la interfaz web.

##### Evaluación de Tailwind CSS
Se propone **Tailwind CSS** como utilitario de estilos junto con React y Vite, no como requisito indispensable sino como herramienta de productividad:

* **A favor:** Permite construir las cuatro vistas adaptables por rol (Estudiante, Docente, Encargado, Administrador) sin alternar constantemente entre archivos HTML y CSS; acorta los tiempos de maquetación, clave para dos estudiantes con tiempo limitado; garantiza un sistema de diseño consistente en toda la aplicación; funciona bien con Vite sin configuración compleja.
* **En contra:** Añade una dependencia y requiere aprender su enfoque de clases utilitarias (`className="..."`), lo que puede dificultar la lectura del HTML para quien no la conozca.

**Alternativa aceptada:** Si el equipo prefiere cero dependencias extra, **CSS Modules con Vite** es totalmente válido y no compromete el proyecto. Tailwind no es obligatorio; se mantiene como recomendación para acelerar la entrega visual.

> **Decisión Frontend:** **React (con Vite, TypeScript y Tailwind CSS opcional)**.

---

### 2.5 Seguridad (Autenticación y Autorización)

Se evalúa la combinación de **JSON Web Tokens (JWT)** y **Bcrypt**.

#### JSON Web Tokens (JWT) + Bcrypt
* **Función:**
  - **Bcrypt:** Algoritmo de hash unidireccional con sal (*salt*) para el almacenamiento seguro de contraseñas de los 4 roles en la base de datos (`RNF-01`).
  - **JWT:** Ficha de sesión firmada digitalmente que identifica al usuario (`userId`) y su rol (`role`). Permite identificar la sesión en cada petición sin guardar sesiones en la memoria del servidor. Se utiliza un **único token** por sesión; no se emplean tokens de renovación (*refresh tokens*) ni campos de versión de sesión, para no agregar trabajo innecesario fuera del alcance académico.

* **Ventajas:**
  - Encaja perfectamente con la API REST desacoplada: el cliente adjunta el token en el encabezado `Authorization: Bearer <token>` de cada petición HTTP.
  - El middleware `MW_AUTH` verifica la firma y expiración del JWT.
  - **Comprobación inmediata de estado y rol:** En cada petición protegida, el servidor consulta directamente la base de datos para confirmar que la cuenta del usuario sigue `Activa` y que su rol coincide con el del token. De este modo, si el Administrador suspende una cuenta (`RF-02`) o cambia el rol de un usuario, el efecto es inmediato en la siguiente petición protegida; no hay periodo de gracia de 15 a 30 minutos con permisos caducos.
  - Deniega accesos no autorizados devolviendo un código `403 Forbidden` (`RNF-04`) cuando un rol autenticado intenta invocar un endpoint ajeno a sus permisos.

* **Desventajas:**
  - Requiere una consulta adicional a la base de datos en cada petición protegida para validar que la cuenta sigue activa y el rol no cambió. Para el alcance de LabControl (una institución, campus único, bajo volumen concurrente), este costo es aceptable y garantiza coherencia inmediata.

* **Diferencia entre códigos 401 y 403:**
  - **401 Unauthorized:** No hay autenticación válida o la sesión expiró/fue revocada. El cliente debe autenticarse primero. Ejemplo: petición sin encabezado `Authorization`, token mal formado, token expirado, o cuenta suspendida/inexistente al consultar la base de datos.
  - **403 Forbidden:** La autenticación es válida (el servidor sabe quién es el usuario), pero el rol del usuario autenticado no tiene permiso para esa acción específica. Ejemplo: un Estudiante con sesión activa intenta llamar a `POST /api/equipos` (solo Administrador) o a `POST /api/loans/deliver` (solo Encargado).

> **Decisión Seguridad:** **JWT único + Bcrypt, con comprobación directa en la base de datos de cuenta activa y rol en cada petición protegida (sin refresh tokens ni versión de sesión)**. Diferenciación clara: `401` = no autenticado o sesión inválida; `403` = autenticado pero sin permiso para la acción.

---

### 2.6 Infraestructura y Despliegue

Se evalúa **Docker y Docker Compose** frente a **Kubernetes**.

#### Opción A: Docker y Docker Compose
* **Función:** Empaquetar la API de Express, el cliente React y la base de datos PostgreSQL en contenedores independientes y coordinar su ejecución local mediante un archivo `docker-compose.yml`.
* **Ventajas:**
  - Garantiza entornos de ejecución 100% idénticos en las computadoras de ambos desarrolladores.
  - Levanta todo el ecosistema (BD + Backend + Frontend) con un solo comando (`docker-compose up`).
  - Aísla la base de datos de pruebas del sistema operativo anfitrión.
* **Desventajas:** Requiere la instalación previa de Docker Desktop.
* **Justificación de uso:** **Es la opción seleccionada.** Proporciona consistencia y facilidad de despliegue local para el equipo de 2 desarrolladores.

#### Opción B: Kubernetes (k8s)
* **Función:** Orquestador distribuido para la automatización del despliegue, escalado y gestión de contenedores a gran escala.
* **Ventajas:** Escalado automático y autorrecuperación en producción distribuida.
* **Desventajas:**
  - Curva de aprendizaje y complejidad operativa sumamente alta (manifiestos YAML complejos, gestión de pods, Ingress, PersistentVolumes).
  - Completamente innecesario para un proyecto académico con una única base de datos y una sola instancia de servidor.
* **Justificación de uso:** **Se descarta explícitamente.** Representa una sobreingeniería injustificada que pondría en riesgo los plazos de entrega.

> **Decisión Infraestructura:** **Docker y Docker Compose (sin Kubernetes)**.

---

## 3. Propuesta Final Recomendada (Tabla Resumen)

A continuación se sintetiza el stack tecnológico seleccionado para el desarrollo del proyecto **LabControl**:

| Capa / Dominio | Tecnología Seleccionada | Función Específica en LabControl | Justificación Clave (Roles / ACID / Viabilidad 2 pers.) |
| :--- | :--- | :--- | :--- |
| **Backend (API REST)** | **Node.js + Express (TypeScript) + Zod** | Servidor de aplicación desacoplado organizado en 3 capas lógicas (Entrada, Negocio, Datos). Expone los endpoints HTTP/JSON y ejecuta los middlewares de seguridad. Zod valida los datos de entrada antes de llegar al controlador (`RNF-04`). | Permite desarrollo ágil y estructurado por capas para 2 desarrolladores; comparte lenguaje TypeScript con el frontend; fácil implementación de middlewares RBAC (`RNF-01`) y validación de peticiones (`RNF-04`). |
| **Persistencia (BD)** | **PostgreSQL** | Motor de base de datos relacional centralizado. Guarda el catálogo de equipos, cuentas, solicitudes, préstamos e incidencias. | Proporciona transacciones ACID nativas con bloqueo de fila (`FOR UPDATE`) para evitar doble asignación de equipos (`RNF-02`), e integridad referencial estricta para bajas lógicas (`RNF-03`, `RN-07`). Soporta índices únicos parciales (`WHERE`) sobre la tabla de préstamos/solicitudes para impedir desde la BD que un mismo equipo tenga más de una aprobación o préstamo activo simultáneo (`RNF-02`, `RN-02`). |
| **ORM / Acceso a Datos** | **Prisma ORM** | Capa de persistencia y mapeo objeto-relacional tipado sobre PostgreSQL. Mantiene esquemas y migraciones. | Facilita transacciones atómicas explícitas (`prisma.$transaction`) para `RNF-02`, garantiza tipado automático en TypeScript y sincroniza la BD entre ambos integrantes. Ejecuta bloqueo explícito de fila (`SELECT ... FOR UPDATE`) dentro de la transacción para impedir doble asignación de equipos (`RNF-02`). |
| **Frontend (UI Web)** | **React + Vite (TypeScript + Tailwind CSS)** | Interfaz de usuario web reactiva y adaptable (SPA) con vistas personalizadas para los 4 roles (`ACT-01` a `ACT-04`). | Permite construir pantallas reactivas para ventanilla (Encargado) y móviles (Estudiante) con diseño adaptable (`RNF-06`); reutiliza interfaces TypeScript del backend. |
| **Seguridad (Auth)** | **JWT único + Bcrypt** | Hash criptográfico de contraseñas (Bcrypt) y ficha de sesión firmada (JWT). El servidor comprueba directamente en la base de datos que la cuenta sigue activa y conserva su rol en cada petición protegida. | Garantiza la segregación de los 4 roles en el servidor (`RNF-01`) y aplica suspensiones o cambios de rol de inmediato (`RF-02`, `RN-01`). `401` = no autenticado/sesión inválida; `403` = autenticado sin permiso para la acción (`RNF-04`). |
| **Infraestructura** | **Docker & Docker Compose** | Contenedorización de la API, el cliente web y PostgreSQL en un entorno de desarrollo idéntico para el equipo. | Levanta todo el entorno con un solo comando, asegurando consistencia entre ambos desarrolladores sin sobrecarga de orquestación (sin Kubernetes). |

---

## 4. Integración de Tecnologías en la Arquitectura por Capas

El siguiente esquema describe cómo se integran operativamente las tecnologías seleccionadas dentro de la arquitectura cliente-servidor por capas aprobada:

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                          CLIENTE WEB ADAPTABLE (FRONTEND)                               │
│                         React + Vite + TypeScript + Tailwind                            │
│                                                                                         │
│  ┌───────────────────────────────────────────────────────────────────────────────────┐  │
│  │ Vistas Adaptables por Rol (Estudiante, Docente, Encargado, Administrador)        │  │
│  │ Cliente Axios / Fetch con Interceptor JWT (Encabezado Authorization: Bearer token) │  │
│  └────────────────────────────────────────┬──────────────────────────────────────────┘  │
└───────────────────────────────────────────┼─────────────────────────────────────────────┘
                                            │ Peticiones HTTP / JSON (REST)
                                            ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                      SERVIDOR DE APLICACIÓN REST (BACKEND)                              │
│                          Node.js + Express + TypeScript                                 │
│                                                                                         │
│  ┌───────────────────────────────────────────────────────────────────────────────────┐  │
│  │ CAPA 1: ENTRADA / CONTROLADORES Y MIDDLEWARES RBAC                                │  │
│  │ - Express Routers (enrutamiento de endpoints)                                     │  │
│  │ - MW_AUTH (Verificación de firma y expiración de JWT; consulta BD para           │  │
│  │   confirmar que la cuenta siga Activa y conserve su rol)                          │  │
│  │ - MW_RBAC (Verificación de permisos por rol ACT-01 a ACT-04: RNF-01)                │  │
│  │ - Zod (Validación de esquemas de req.body, req.params y req.query)               │  │
│  └────────────────────────────────────────┬──────────────────────────────────────────┘  │
│                                           │ Objetos DTO / Invocación interna
│  ┌────────────────────────────────────────▼──────────────────────────────────────────┐  │
│  │ CAPA 2: LÓGICA DE NEGOCIO Y DOMINIO (SERVICIOS)                                   │  │
│  │ - Servicio de Inventario y Bajas Lógicas (RN-07)                                  │  │
│  │ - Servicio de Préstamos (Máquina de estados finitos)                              │  │
│  │ - Motor Dinámico ACT-SYS: Cálculo de vencimientos y bloqueo de estudiante (RN-01)│  │
│  └────────────────────────────────────────┬──────────────────────────────────────────┘  │
│                                           │ Invocación de Métodos ORM
│  ┌────────────────────────────────────────▼──────────────────────────────────────────┐  │
│  │ CAPA 3: ACCESO A DATOS Y TRANSACCIONES (REPOSITORIOS)                             │  │
│  │ - Cliente Prisma ORM (PrismaClient)                                               │  │
│  │ - Bloques Transaccionales Atómicos: prisma.$transaction(...) (RNF-02)              │  │
│  └────────────────────────────────────────┬──────────────────────────────────────────┘  │
└───────────────────────────────────────────┼─────────────────────────────────────────────┘
                                            │ Protocolo PostgreSQL / SQL
                                            ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                        CAPA DE PERSISTENCIA (BASE DE DATOS)                             │
│                         PostgreSQL en Contenedor Docker                                 │
│                                                                                         │
│  - Integridad referencial mediante FOREIGN KEY, UNIQUE y NOT NULL (RNF-03).             │
│  - Control de concurrencia y aislamiento ACID sobre la tabla de inventario (RNF-02).   │
│  - Inmutabilidad de la bitácora de historial y baja lógica (RNF-05, RN-07).            │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### 4.1 Flujo Detallado de una Operación Crítica (Ejemplo: Aprobación de Solicitud por Docente)
1. **Cliente (React):** El docente (`ACT-03`) presiona "Autorizar" en una solicitud de préstamo en su panel visual. React envía una petición `POST /api/requests/:id/approve` con el token JWT en el encabezado `Authorization`.
2. **Entrada y Seguridad (Express + JWT + BD):** `MW_AUTH` verifica la firma y expiración del JWT. A continuación, el servidor consulta directamente la base de datos para confirmar que la cuenta del docente sigue `Activa` y que su rol sigue siendo `ACT-03`. `MW_RBAC` comprueba que el rol tenga permiso para aprobar solicitudes. Si la cuenta no existe, está suspendida o el rol no permite la acción, se rechaza con `401` o `403` respectivamente (`RNF-01`, `RNF-04`).
3. **Lógica de Negocio (Servicios):** El controlador invoca a `LoansService.approveRequest(...)`. El servicio invoca al motor `ACT-SYS` para validar que la solicitud siga en estado `Pendiente` y que el equipo esté `Disponible`.
4. **Acceso a Datos y Atomicidad (Prisma + PostgreSQL):** El servicio ejecuta un bloque `prisma.$transaction(async (prisma) => { ... })`. Dentro de la transacción, se ejecuta un bloqueo de fila explícito mediante SQL raw (`prisma.$queryRaw\`SELECT ... FROM "Equipo" WHERE id = ${id} FOR UPDATE\``) sobre el equipo individual, manteniéndolo bloqueado hasta que la transacción confirme o revierta. Si el equipo sigue `Disponible`, se actualiza la solicitud a `Aprobada` y el equipo a `Reservado` en un solo commit atómico (`RNF-02`). Si otro proceso intentó aprobarlo simultáneamente, la segunda transacción detecta que el equipo ya no está disponible y rechaza la operación con `409 Conflict` (`RNF-04`).
5. **Respuesta al Cliente:** El servidor responde `200 OK` con la información actualizada en formato JSON, y React actualiza la interfaz en pantalla sin recargar la página (`RNF-06`).

---


## 5. Estado del Documento y Próximos Pasos

- **Estado:** Propuesta de Stack Tecnológico evaluada, justificada y finalizada en su totalidad.
- **Ubicación:** Guardada únicamente en `docs/PROPUESTA_STACK.md` sin copias en la raíz del proyecto.
- **Restricción activa:** No se ha generado código ejecutable ni diseño detallado de base de datos (tablas o migraciones Prisma) en cumplimiento con la instrucción de esperar la revisión y autorización formal del stack tecnológico por parte del equipo.

---


