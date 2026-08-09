## 💼 Experience (Long Version)

**Centro CAF Acámbaro** — *Full-Stack Developer (Contract)*  
*Acámbaro, GTO | March 2025 – Present*

- **Product Deployment:** Designed and deployed a production-grade clinical management platform used daily by medical staff to streamline patient scheduling, billing, and operational analytics.
- **Micro-Architecture:** Architected a modular **Vertical Slice** (feature-based) system using Next.js 16, TypeScript, and Prisma, improving maintainability and enabling rapid feature delivery.
- **Security & RBAC:** Implemented Role-Based Access Control (Admin, Editor, Viewer) supporting secure multi-user workflows for physiotherapists and administrative staff.
- **DB Optimization:** Optimized database performance with strategic indexing (`clientId`, `sessionDate`, `userId`), enabling near-instant weekly agenda queries and patient record retrieval.
- **Performance Caching:** Reduced database load by introducing Next.js data caching (`unstable_cache`) and precise cache invalidation via `revalidatePath`, improving analytics performance.
- **Server-First Strategy:** Applied Server-First architecture and minimized client bundles, significantly improving initial load speed and overall responsiveness.
- **Refactoring:** Refactored the initial MVP over 2 months to improve scalability, code organization, and long-term maintainability.
- **Infrastructure:** Deployed on Vercel with Neon PostgreSQL using serverless-optimized connection handling; system has maintained **100% uptime over 3+ months** in production.
- **Business Impact:** Platform currently supports real patient intake, contributing to new appointment acquisition through the public landing workflow.

> **Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Prisma, PostgreSQL (Neon), Better Auth, Tailwind CSS, Zod, Vercel


## 🏥 Sistema de Gestión Clínica — Plataforma Web Full-Stack

> **¿Tu clínica, consultorio o centro de salud sigue operando con hojas de cálculo, agendas de papel o sistemas que no se entienden entre sí?**
> Desarrollé este sistema para un cliente real y está en producción. Puedo construir uno igual (o mejor) para ti.

---

### ¿Qué es este proyecto?

Una **plataforma web de gestión clínica integral**, desarrollada a medida para un centro multidisciplinario (fisioterapia, psicología y nutrición). Combina una **landing page pública** orientada a captar nuevos pacientes con un **dashboard privado** para el equipo clínico y administrativo.

Lleva **más de 3 meses en producción** sin interrupciones, soportando la operación diaria completa del centro.

---

### ✅ ¿Qué hace el sistema?

#### 📅 Agenda Clínica Inteligente
- Calendario semanal interactivo con slots horarios visuales (libres, pendientes, asistidos, cancelados).
- Bloqueo de conflictos de horario en tiempo real con modales de advertencia y confirmación.
- Control de estados de sesión y flujo transaccional seguro.

#### 👥 Expediente de Pacientes
- Alta, edición y búsqueda de pacientes con soporte para paginación y filtros.
- Vista de expediente individual: historial de sesiones, paquetes terapéuticos activos, pagos y balance.

#### 💊 Paquetes Terapéuticos
- Catálogo configurable de paquetes (ej. "Paquete de 10 sesiones de Fisioterapia").
- Asignación de paquetes a pacientes con seguimiento de sesiones consumidas y adeudos.

#### 💳 Control de Pagos
- Registro de cobros vinculados al expediente del paciente.
- Seguimiento financiero individual y reportes de ingresos.

#### 📊 Analítica de Negocio
- Dashboard con métricas clave: ingresos mensuales, sesiones por especialista, terapias más solicitadas.
- Manejo de rangos de fechas con precisión de zona horaria para no desvirtuar reportes.

#### 🔒 Seguridad y Roles (RBAC)
- Roles diferenciados: Administrador, Editor, Viewer.
- Autenticación segura con manejo de sesiones expiradas y redirección automática al login.

#### 🌐 Landing Page Pública
- Página informativa del centro, optimizada para **SEO** y captación de nuevos pacientes.
- Integrado con el flujo de agendamiento del dashboard.

---

### 🛠️ Stack Tecnológico

| Capa | Tecnología |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 |
| Lenguaje | TypeScript 5 |
| Base de datos | PostgreSQL (Neon, serverless) |
| ORM | Prisma 7 |
| Autenticación | Better Auth |
| UI | Tailwind CSS + Shadcn UI + Radix UI |
| Validación | Zod 4 |
| Hosting | Vercel |

---

### 🏗️ Arquitectura y Calidad

- **Vertical Slices (Feature-Based):** Cada módulo (agenda, pacientes, pagos, etc.) es completamente independiente y autocontenido. Fácil de escalar y mantener.
- **Server-First:** La mayor parte del procesamiento ocurre en el servidor, lo que garantiza cargas rápidas e información siempre actualizada.
- **Índices de base de datos estratégicos** para consultas ultrarrápidas en la agenda y expedientes.
- **Caché inteligente** con invalidación quirúrgica: los reportes no golpean la base de datos en cada visita.
- **100% uptime** en producción en Vercel + Neon durante 3+ meses.

---

### 💡 ¿Para quién es ideal este tipo de sistema?

- Clínicas de fisioterapia, rehabilitación, psicología, nutrición, odontología.
- Consultorios médicos con múltiples especialistas.
- Centros de bienestar que quieren profesionalizar su operación.
- Cualquier negocio de salud que facture por sesiones o paquetes de servicios.

---

### 📩 ¿Te interesa algo similar?

Cuéntame tu caso. Puedo adaptar este sistema a tu especialidad, tu equipo y tu flujo de trabajo. Trabajo con entregas incrementales para que veas resultados desde la primera semana.

> **→ Escríbeme y hablamos.**
