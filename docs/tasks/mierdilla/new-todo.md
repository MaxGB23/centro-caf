# 📝 Roadmap Técnico & Pendientes

Documento vivo de tareas pendientes. Lo completado se archiva o se elimina.

---

## 🎨 1. UX & UI Refinements (Prioridad Alta)

### 🛡️ Dialog Safety (Prevención de Cierre Accidental)
Implementar bloqueo de cierre en diálogos cuando hay una acción en curso (`isPending`).
Evita que el usuario pierda el contexto o cancele la mutación accidentalmente haciendo click fuera.

**Snippet de Implementación Reference:**
```tsx
<Dialog
  open={open}
  onOpenChange={(newOpen) => {
    // Si intenta cerrar (!newOpen) pero está cargando (isPending), bloqueamos.
    if (!newOpen && isPending) return;
    onOpenChange(newOpen);
  }}
>
```

**Estado por Módulo:**
- [x] **Clients:**
    - [x] `CreateClientDialog` (`src/modules/clients/components/dialogs/create-client-dialog.tsx`)
    - [x] `UpdateClientDialog` (`src/modules/clients/components/dialogs/edit-client-dialog.tsx`)
    - [x] `DeleteClientDialog`
- [x] **Sessions:**
    - [x] `CreateSessionDialog`
    - [x] `UpdateSessionDialog`
    - [x] `DeleteSessionDialog`
- [x] **Payments:**
    - [x] `CreatePaymentDialog`
    - [x] `UpdatePaymentDialog`
    - [x] `DeletePaymentDialog`
- [x] **Packages:**
    - [x] `CreatePackageDialog`
    - [x] `UpdatePackageDialog` (`src/modules/packages/components/edit-package-dialog.tsx`)
    - [x] `DeletePackageDialog`
- [x] **Users:**
    - [x] `CreateUserDialog`
    - [x] `UpdateUserDialog`
    - [x] `DeleteUserDialog`
### ⏳ Loading Button & Pattern Standard
Estandarizar el feedback visual de carga en botones y formularios usando `useTransition`.

**Objetivos:**
- Migrar de `useState` a `useTransition` donde aplique para aprovechar el manejo concurrente de React.
- Implementar un componente `LoadingButton` reutilizable o estandarizar el uso de `IconLoader` dentro de `Button`.
- Usar `<fieldset disabled={isPending}>` para bloquear inputs masivamente durante la carga.

**Referencia (Draft):** `docs/tasks/to-do/LOADING_PATTERNS_DRAFT.md`

**Estado por Módulo:**
- [x] **Global UI:** Crear/Refinar componente `LoadingButton`.
- [x] **Auth:** Formulario de Login (casos especiales con `useState` pueden aplicar).
- [x] **Dialogs:** Revisar implementación actual y unificar estilos.

---

## 🏗️ 2. Arquitectura & Limpieza (Estado Actual)

### 🔒 Seguridad de Datos (Completado ✅)
- Módulos `Clients`, `Packages`, `Sessions`, `Payments` y `Users` auditados y asegurados con Guards (`validateSession` / `validateAdmin`).
- Helpers de fechas (`date-helpers`) estandarizados.

### 🧹 Deuda Técnica Pendiente
- [ ] **Refactor de Tablas:** Consolidar definiciones de columnas y componentes de tabla si aún hay duplicidad entre módulos.
- [ ] **Limpieza de Errores:** Eliminar `mapActionError` obsoleto si aún existe en `src/core/errors/error-mapping.ts`.
- [ ] **Package Definitions:** Módulo administrativo pendiente de revisión/creación robusta (similar a Users).

---

## 🚀 3. Siguientes Pasos (Next Action)
1.  Revisar formularios de autenticación (Login) para implementar `LoadingButton`.
2.  Evaluar eliminación de `IconLoader` manual en otros componentes.
