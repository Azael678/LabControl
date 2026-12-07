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
  - Requiere integrar librerías adicionales para validación de entradas o generación de documentación.
* **Justificación frente a nuestras necesidades:** Es la opción más pragmática para dos desarrolladores con tiempo limitado. Permite implementar con claridad las rutas públicas (login), los guardianes de los 4 roles, el motor dinámico `ACT-SYS` y las transacciones atómicas sin la sobrecarga de configuración de frameworks más pesados.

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

#### Opción Seleccionada: PostgreSQL
* **Función:** Sistema de gestión de bases de datos relacional avanzado, altamente robusto en el manejo de restricciones de integridad referencial (`RNF-03`) y transacciones concurrentes con aislamiento estricto.
* **Ventajas y Justificación:** Soporte nativo para niveles de aislamiento transaccional y bloqueos de fila explícitos (`SELECT ... FOR UPDATE`), garantizando que la aprobación concurrente de un mismo equipo por dos docentes falle de forma limpia en la segunda petición (`RNF-02`), además de asegurar restricciones estrictas de llaves foráneas y baja lógica (`RN-07`).

---

### 2.3 ORM / Capa de Acceso a Datos

#### Opción Seleccionada: Prisma ORM
* **Función:** ORM moderno para TypeScript y Node.js que proporciona un esquema declarativo, migraciones automáticas y un cliente tipado de manera segura.
* **Ventajas y Justificación:** Tipado estricto automático de extremo a extremo, facilitando la implementación de transacciones atómicas explícitas (`prisma.$transaction`) para prevenir doble asignación de equipos (`RNF-02`) y asegurando un esquema relacional sincronizado para ambos desarrolladores.

---

### 2.4 Frontend (Interfaz de Usuario y Cliente Web Adaptable)

#### Opción Seleccionada: React (con Vite y TypeScript)
* **Función:** Biblioteca basada en componentes para construir interfaces de usuario reactivas y adaptables para dispositivos móviles y escritorios (`RNF-06`).
* **Ventajas y Justificación:** Modularidad en componentes, facilidad para construir vistas adaptables dedicadas según los 4 roles (Estudiante, Docente, Encargado, Administrador) y compatibilidad perfecta con TypeScript.

---

### 2.5 Seguridad (Autenticación y Autorización)

#### Opción Seleccionada: JSON Web Tokens (JWT) y Bcrypt
* **Función:** Mecanismo de autenticación basado en tokens firmados digitalmente para verificar identidad, acompañado de cifrado de contraseñas con hash unidireccional (`RNF-01`).
* **Ventajas y Justificación:** Permite que los middlewares del servidor (`MW_AUTH` y `MW_RBAC`) validen de manera inmutable el rol del usuario (`ACT-01` a `ACT-04`) en cada petición HTTP, asegurando el cumplimiento de `RNF-01`.

---

### 2.6 Infraestructura y Despliegue

#### Opción Seleccionada: Docker y Docker Compose (Sin Kubernetes)
* **Función:** Contenedorización y orquestación local de servicios.
* **Ventajas y Justificación:** Permite levantar con un solo comando la base de datos, el servidor y el cliente web interconectados de forma idéntica en las computadoras de ambos desarrolladores. Se descarta explícitamente Kubernetes por ser una sobreingeniería innecesaria para un equipo de dos personas.

