# 🏗️ Arquitectura y Estructura del Proyecto

Este documento detalla la organización de carpetas y archivos del proyecto `Centro-CAF-Acambaro`, diseñado para facilitar el mantenimiento y la escalabilidad mediante una arquitectura modular.

---

## 📂 Directorios Principales

### 🌐 `src/app/` (Rutas y Páginas)
Utiliza Next.js 16 App Router. Las carpetas con paréntesis `()` son grupos de rutas que no afectan la URL.

- **`(auth)/`**: Rutas de autenticación (Login y Registro(Legacy)).
- **`(dashboard)/`**: Área principal de la aplicación protegida.
  - **`dashboard/`**: Página de inicio del panel.
  - **`(administracion)/administracion/`**: Gestión de usuarios (empleados) y configuración de paquetes.
  - **`analiticas/`**: Tableros de métricas y gráficos.
  - **`cliente/[id]/`**: Detalle profundo de un paciente, historial de sesiones y pagos.
  - **`perfil/`**: Gestión de datos personales del usuario logueado.
- **`api/`**: Endpoints de API adicionales (se prefieren Server Actions a menos que sea necesario).

### 🧩 `src/modules/` (Lógica de Dominio)
Sigue un patrón modular por dominio de negocio. Cada módulo suele contener:
- `actions/`: Server Actions para mutaciones (Create, Update, Delete).
- `queries/`: Funciones de lectura de base de datos exclusivas del servidor.
- `components/`: Componentes de UI específicos de ese dominio.
- `schema.ts`: Definiciones de validación (Zod) y tipos. (Puede ser co-located con actions si cumple con Rules)

**Módulos actuales:**
- **`clients/`**: Gestión de pacientes y su información básica.
- **`packages/`**: Definición y asignación de paquetes de sesiones.
- **`payments/`**: Registro de transacciones financieras.
- **`sessions/`**: Control de asistencias y registros de sesiones.
- **`users/`**: Gestión de acceso y roles de administradores/empleados.
<!-- Futuro: Gestión de Paquetes (CRUD), eliminando el uso de enums y precios no escalables -->

### ⚙️ `src/core/` (Infraestructura y Base)
Contiene la base técnica sobre la que se construye el negocio.
- **`auth/`**: Configuración de Better Auth, guardias de seguridad y toasts específicos de sesión.
- **`db/`**: Cliente de Prisma (`prisma.ts`).
- **`ui/`**: Componentes atómicos/primitivos (Shadcn/Radix) como Button, Card, Dialog, etc.
- **`providers/`**: Proveedores de contexto global (Tema, QueryClient, Toast).
- **`utils/`**: Utilidades de bajo nivel y validaciones genéricas.

### 🤝 `src/shared/` (Elementos Compartidos)
Componentes y utilidades que se usan en múltiples módulos.
- **`components/`**: Patrones complejos como `data-table/`, layouts globales (`app-sidebar/`, `site-header/`).
- **`utils/`**: Helpers de fechas (`date-helpers.ts`), formateo de moneda y lógica de paquetes.
- **`constants/`**: Enums y configuraciones compartidas.
- **`lib/`**: Configuraciones de librerías externas (ej. `searchparams.ts`).

### 🗄️ `prisma/`
- **`schema.prisma`**: Fuente de verdad del modelo de datos.
- **`migrations/`**: Historial de cambios en la base de datos.
- **`seed.ts`**: (Si existe) Datos iniciales para desarrollo.

### 📄 Otros
- **`docs/`**: Documentación técnica y reglas de refactorización.
- **`public/`**: Activos estáticos (imágenes, favicons).
- **`scripts/`**: Scripts de utilidad para mantenimiento o migración.

---

## 🛠️ Patrones de Diseño Obligatorios

1.  **Server-First**: El fetching de datos y la validación ocurren en el servidor (`RSC` y `Server Actions`).
2.  **Atomización**: Los archivos deben tener una sola responsabilidad (ver `REFACTOR_RULES.md`).
3.  **Co-location**: Mantener el código lo más cerca posible de donde se usa (dentro de su módulo).
