# 🚀 Plan Maestro: Sistema de Paquetes Dinámicos y Gestión Avanzada

Este documento consolida la estrategia de arquitectura y las mejoras de gestión del ciclo de vida en un plan de ejecución unificado.

**Objetivo Estratégico:** 
Migrar de una configuración "hardcoded" a un sistema dinámico (DB) sin interrumpir la operación actual, y habilitar herramientas de gestión (Terminar/Editar) para los administradores.

---

## 📅 Fase 1: Cimientos de Arquitectura (Backend)

*Objetivo: Preparar la base de datos y la capa de acceso a datos.*

### 1.1 Base de Datos & Modelado
- [x] **Schema Definition:** Crear el modelo `PackageDefinition` en `prisma/schema.prisma`.
    - Campos: `id` (String @id), `name`, `sessions` (Int), `price` (Float), `status` (String @default("Activo")), `description` (String?).
- [x] **Refactor Enum to String (CRÍTICO):** Modificar `ClientPackage` para que `packageType` sea `String` en lugar de `Enum`.
    - *Necesario para soportar IDs nuevos que no están en el Enum hardcoded.*
    - Actualizar seed/migración para asegurar que los datos existentes (S1, S5, etc.) se preserven como texto.
- [x] **Migration:** Generar y aplicar la migración (`pnpm prisma migrate dev --name add_package_definitions_and_string_type`).
- [x] **Idempotent Seeding:** Crear `prisma/seed-packages.ts`.
    - **Integridad:** Los IDs (`S1`, `P_OFERTA`) deben coincidir EXACTAMENTE con `src/shared/constants/packages.ts`.

### 1.2 Capa de Datos (Server Actions & Queries)
- [x] **Cached Getter con Fallback:** Implementar `getCachedPackageDefinitions` con `unstable_cache`.
    - **Estrategia de Seguridad:** Si la DB devuelve 0 registros (o falla), retornar el objeto `PACKAGE_CONFIG` (constantes) mapeado. Esto evita "pantallas blancas" durante la transición.
- [x] **Admin Actions:** Crear Server Actions (`ActionResult`) para gestión:
    - `create-package-def.ts`: Validar ID único (solo letras/números/guiones).
    - `update-package-def.ts`: **Solo permitir editar** Precio, Nombre, Estado. **Bloquear** ID y Sesiones (por integridad histórica).
    - `toggle-package-status.ts`: Cambiar estado (Activo <-> Inactivo).

---

## 💻 Fase 2: Panel de Administración (UI)

*Objetivo: Crear la interfaz para gestionar los tipos de paquetes.*

- [x] **Module Setup:** Estructura en `src/modules/package-definitions`.
- [x] **Page:** `/dashboard/administracion/paquetes`.
- [x] **Components:**
    - [x] `PackageDefinitionsTable`: Tabla con badges de estado y menú de acciones.
    - [x] `CreatePackageDefDialog`: Input de ID manual (ej: "S12"). Input numérico para sesiones.
    - [x] `EditPackageDefDialog`: Inputs de ID y Sesiones **deshabilitados (read-only)**.
    - [x] `ArchiveConfirmDialog`: Confirmar cambio de estado (explicar que no borra historial).

---

## 🔄 Fase 3: Migración del Core (Refactorización)

*Objetivo: Reemplazar el uso de constantes estáticas por los nuevos datos dinámicos.*

### 3.1 Auditoría y Reemplazo de Lecturas
- [x] **Búsqueda Global:** Identificar TODOS los usos de `getPackageSessionsTotal` y `PACKAGE_CONFIG`.
    - *Afectados probables:* `get-client-packages.ts`, `get-dashboard-data.ts`, `get-package-sessions-summary.ts`, `update-session.ts`, `create-session.ts`.
- [x] **Refactorización de Queries:**
    - Modificar queries para hacer `Promise.all([dataQuery, getCachedPackageDefinitions()])`.
    - Crear mapas de búsqueda (`const limitsMap = new Map(...)`).
    - Inyectar el límite (`sessionsTotal`) en los resultados, reemplazando la importación estática.

### 3.2 Actualización de Componentes de Escritura (Actions)
- [x] **Create/Update Client Package:**
    - En `create-package.ts` y `update-package.ts`: Validar que el `packageId` exista en la DB (o caché) en lugar de en `PACKAGE_CONFIG`.
    - Permitir seleccionar paquetes con status `Inactivo` SOLAMENTE si es una edición de un paquete existente (para no romper referencias viejas).

### 3.3 Selectores en UI
- [x] **Dynamic Selects:** Actualizar `CreatePackageDialog` y `EditPackageDialog`.
    - Usar `getCachedPackageDefinitions`.
    - **Filtrado Inteligente:**
        - Al Crear: Mostrar solo `Activos`.
        - Al Editar: Mostrar `Activos` + `El Paquete Actual` (aunque esté inactivo).

---

## ⚙️ Fase 4: Gestión Avanzada (Ciclo de Vida)

*Objetivo: Dar control manual sobre el estado de los paquetes de clientes.*

### 4.1 Acción "Terminar Paquete"
- [x] **Server Action `terminatePackage(packageId)`:**
    - Validar rol Admin/Editor.
    - Set `status = "Terminado"`.
    - Revalidar paths.
- [x] **Integración UI:** Añadir opción en `PackageActions` dropdown.

### 4.2 Edición Flexible de Fechas
- [x] **DatePicker en `EditPackageDialog`:**
    - Añadir campo `startDate` al form schema.
    - Permitir editar la fecha de inicio (útil para correcciones de captura).
    - Actualizar server action `updatePackage`.ts` para aceptar `startDate` en el schema.
- [x] **Frontend:** Añadir `DatePicker` en `EditPackageDialog`.
    - **Política:** Permitir edición libre. Confiamos en el criterio del administrador.

---

## 🧪 Fase 5: Quality Assurance (QA) & Limpieza

*Objetivo: Verificar integridad y eliminar deuda técnica.*

### 5.1 Verificación Crítica
- [ ] **Test de Cupo Dinámico:**
    1. Crear tipo de paquete "Test3" con 3 sesiones.
    2. Asignar a cliente.
    3. Agendar 3 sesiones.
    4. Verificar que **no** deja agendar la 4ta ("Límite alcanzado").
- [ ] **Test de Integridad Histórica:**
    1. Editar el PRECIO de "Test3".
    2. Verificar que los paquetes *ya vendidos* mantienen su precio original (no se afectan retroactivamente).
    3. Verificar que *nuevas ventas* usan el precio nuevo.

### 5.2 Limpieza Final
- [x] **Deprecation:** Eliminar archivos `src/shared/constants/packages.ts`.
- [x] **Code Cleanup:** Buscar y eliminar imports no utilizados.
- [x] **Full Build:** Ejecutar `pnpm build` para asegurar que no hay referencias rotas.
