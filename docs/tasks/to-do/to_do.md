# 📝 Backlog & Roadmap Técnico

## 🏗️ Arquitectura & Errores (Result Pattern)

> **Contexto:** Definido en `PROPUESTA_NEG_VS_TEC.md`. Separación estricta entre errores de negocio (Resultados) y técnicos (Excepciones).

### 📜 Rule oficial

handleActionError:
- loggea siempre
- SOLO transforma errores conocidos
- SI duda → lanza (throw)

Las Server Actions:
- no leen .message
- no conocen códigos técnicos
- solo retornan ActionResult

El Frontend:
- reacciona a success

### ✅ Implementación Estrategia de Errores (handleActionError)
Implementación técnica del nuevo contrato de errores (Result Pattern estricto).

- [x] **1. Contratos de Tipo (`types/index.ts`):** Añadir `code` (con legacy optional support temporal o mandatory fix inmediato) a `ActionResult`.
- [x] **2. Core Logic (`handle-action-error.ts`):** Crear función central "portero" que clasifica vs explota.
- [x] **3. Refactor Clients Actions:** Actualizar `create/update/delete` para usar `handleActionError`.
- [x] **4. Refactor Clients UI:** Verificar que `create-client-dialog` y otros componentes manejen bien el nuevo objeto.

### �️ Security & Guards Consistency
> **Objetivo:** Asegurar que todos los Guards (`validate*`) se ejecuten DENTRO del bloque `try/catch` para evitar crashes (Error Boundary) y permitir feedback visual sutil ("Showcase Mode").
> **Contexto:** `docs/architecture/HANDLING_PERMISSIONS_AND_ERRORS.md`

#### Patrón a Implementar:
```ts
// ❌ Antes (Crash)
await validateAdmin();
try { ... }

// ✅ Ahora (Safe + Toast)
try {
  await validateAdmin();
  ...
} catch (e) { return handleActionError(e); }
```

**Módulos por revisar:**
- [x] **Clients:** `create`, `update`, `delete`.
- [x] **Users:** `create`, `update`, `delete` (Confirmar implementación).
- [x] **Packages:** `create`, `update`, `delete`.
- [x] **Payments:** `create`, `update`, `delete`.
- [x] **Sessions:** `create`, `update`, `delete`.

---

### �📋 Fase 1: Core de Negocio (Prioridad Alta)
Refactorizar estos módulos primero para validar la arquitectura en flujos de alto uso.

**Checklist por módulo:**
- ✅ Migrar acciones a `ActionResult` + `handleActionError`
- ✅ Aplicar `useTransition` en componentes UI
- ✅ Unificar naming (inglés, alineado con Prisma)
- ✅ Usar `safeParse` + `result.data` (no `.parse()` directo)
- ✅ Usar destructuring en actions (ej: `const { name, age } = result.data`)

#### Clients ✅ COMPLETO
- [x] Actions migradas a `ActionResult`
- [x] UI `useTransition` (3/3 completo)
- [x] **Naming:** Unificado a `pathology` (inglés)
- [x] **Destructuring:** Estandarizado en todas las actions

#### Payments
- [x] Actions migradas a `ActionResult`
- [x] UI `useTransition` completo (3/3)
- [x] **Naming:** OK (`method` se mantiene para evitar conflicto con palabra reservada `type`)

#### Sessions ✅ COMPLETO
- [x] Actions: Migrar a `ActionResult` completo (actualmente usan `throw`)
- [x] UI `useTransition`
- [x] **Naming:** Verificar consistencia inglés

#### Packages (Asignaciones) ✅ COMPLETO
- [x] Actions: Migrar a `ActionResult`
- [x] UI `useTransition`
- [x] **Naming:** Verificar consistencia inglés
- [x] **Destructuring:** Estandarizado en actions

### 📋 Fase 2: Módulos Administrativos (Prioridad Baja)
Estos módulos son más complejos o de uso interno, se migrarán al final una vez estabilizada la Fase 1.
- [x] **Users (Admin):** ✅ Refactorizado como "Modelo de Oro" para administración.
- [ ] **Package Definitions (Futuro):** *Pendiente de implementación*. Heredará la estructura pulida de `Users`.


#### Users ✅ COMPLETO - "Modelo de Oro"
- [x] **Backend (Actions):**
  - [x] `create-user.ts`: Migrado a ActionResult + safeParse + destructuring
  - [x] `update-user.ts`: Refactor completo a patrón estándar (con soporte para warnings)
  - [x] `delete-user.ts`: Refactor completo a patrón estándar (migrado de adminAction)
- [x] **Service:**
  - [x] Agregado `deleteUserAsAdmin` al UserManagementService
  - [x] Validación de auto-eliminación en service layer
- [x] **Frontend (UI):**
  - [x] `create-user-dialog.tsx`: Migrado a ActionResult pattern
  - [x] `edit-user-dialog.tsx`: Migrado a ActionResult pattern con soporte para warnings
  - [x] `delete-user-dialog.tsx`: Migrado a ActionResult pattern
- [x] **Build:** ✅ Verificado exitosamente

**Logros clave:**
- ✅ Eliminado patrón legacy `adminAction`
- ✅ Acceso a DB solo vía service layer (no Prisma directo en actions)
- ✅ Manejo centralizado de errores con `handleActionError`
- ✅ Soporte para warnings en actualizaciones parciales (password update)
- ✅ Validación con `safeParse` en todas las actions
- ✅ TypeScript discriminated unions manejadas correctamente


--- 

### 📂 Estrategia de Archivos de Errores (Centralización)
Plan para limpiar la dispersión actual de definiciones de error y unificar la lógica.

#### 🏗️ Componentes del Sistema
1.  **`src/core/errors/error-codes.ts`**: 🧠 **Códigos**. Constantes duras (`APP_ERROR_CODES`). Única fuente de verdad para IFs y lógica programática (`if (code === APP_ERROR_CODES.LIMIT_REACHED)`).
2.  **`src/core/errors/error-messages.ts`**: 🗣️ **Mensajes**. Diccionario de Textos (`APP_ERRORS_ES`). Solo para traducción humana. El código nunca debería depender de estos strings para lógica, solo para mostrar.
3.  **`src/core/errors/handle-action-error.ts`**: 🛡️ **El Portero**. Función (`handleActionError`) que atrapa `unknown` en Server Actions. Decide si es un error recuperable (retorna `result`) o fatal (hace `throw`).
4.  **`src/core/errors/error-mapping.ts`**: 🛠️ **Utilidades**. Helpers pequeños (`getErrorMessage`) para traducir códigos. *Legacy: ya no debe contener lógica de mapeo compleja*.

#### 🧹 Tareas de Limpieza y Migración
- [x] **Deprecar `auth-errors.ts` y `errors.ts`:** Códigos movidos a `error-codes.ts` y Mensajes a `error-messages.ts`.
- [x] **Limpiar Diccionario:** Eliminar claves de error no utilizadas (`FAILED_TO_UNLINK...`) detectadas en análisis previo.
- [ ] **Eliminar `mapActionError`:** Borrar función obsoleta de `error-mapping.ts`.
- [x] **Migrar Errores de Guards:** Movidos a `src/core/errors/custom-errors.ts`.


## 🎨 UX & Feedback (Toasts & Loading)

> **Contexto:** Definido en `ABSTRACCION_TOAST.md` y `LOADING_PATTERNS_DRAFT.md`.

### 📋 Tareas Pendientes
- [x] **Eliminar Deuda Técnica:** Borrar `src/core/auth/auth-toasts.ts`.
- [x] **Migrar Login:** Refactorizar `LoginForm` para usar `toast` nativo (sin wrappers intermedios).
- [ ] **Estandarizar Loading (useTransition):** Implementar patrón en módulos `Clients`, `Sessions`, `Payments` a medida que se refactorizan.
    - [ ] Clients 
        - [x] CreateClientDialog
        - [ ] ClientInfo (Update) - Pendiente migración manual
        - [ ] ClientActions (Delete) - Pendiente migración manual
    - [ ] Sessions
    - [x] Payments (completo)
    - [ ] **Dialog Safety:** Implementar bloqueo de cierre (`onOpenChange` shield) en diálogos durante submits (`DIALOG_SAFETY_UX.md`).

### 📏 Reglas de Ubicación de Mensajes

#### 1. Backend (Server Action) - Fuente de Verdad 🧠
Define el mensaje aquí si describe **por qué** falló el sistema o la regla de negocio.
*   ✅ **Sí:** Estado del sistema, DB, Permisos, Reglas de Negocio.
*   📝 *Ejemplo:* `"Tu paquete ha expirado"`, `"Email ya registrado"`.
*   ❌ **No:** Instrucciones visuales (`"Haz click en el botón rojo"`).

#### 2. Frontend (Componente UI) - Feedback UX 🎨
Define el mensaje aquí si es feedback visual inmediato o éxito.
*   ✅ **Sí:** Toasts de éxito, estados vacíos, validaciones de UI locales.
*   📝 *Ejemplo:* `"Cambios guardados"`, `"Selecciona una opción"`.
*   ❌ **No:** Adivinar errores de negocio (`if 400 -> "Usuario existe"` 🚫).

#### 3. Prohibido 🚫
*   ❌ **Frontend Adivino:** Nunca inventes la causa de un error en el cliente basándote solo en un status genérico.
*   ❌ **Backend Diseñador:** Nunca mandes instrucciones de UI desde el servidor.

---

## 💰 Lógica de Negocio y Visualización (Adeudos)

> **Contexto:** La columna "Adeudo" en la tabla de clientes mostraba "Pagado" ($0) erróneamente cuando un cliente tenía deudas históricas pero no tenía un paquete activo.

### 📝 Decisión: Redefinición en Backend (Opción 1)
Se decidió modificar la lógica del backend (`getDashboardClients`) para que el campo `adeudo` represente la **Deuda Total Global** del cliente.

**Plan de Acción:**
- [ ] **Backend Query (`getDashboardClients`):**
    - Modificar el cálculo de `adeudo`.
    - Iterar sobre **todos** los paquetes del cliente (históricos y activos).
    - Sumar `(precio - pagado)` de cada uno.
    - Devolver el total acumulado en el campo `adeudo`.
- [ ] **Consistencia:**
    - Mantener el nombre del campo `adeudo` (sin crear `totalDebt` duplicado) para minimizar refactor en frontend.
    - El significado semántico cambia de "Deuda Paquete Actual" a "Deuda Total Cliente".
- [ ] **Frontend:**
    - La columna mostrará automáticamente el saldo total pendiente.
    - Se elimina el mensaje engañoso de "Pagado" cuando existen deudas viejas.

---

## 🔧 Refactorización de Naming (Clients Schema)

> **Contexto:** El esquema de cliente actual (`clientSchema` en `schemas.ts`) mezcla español e inglés, y no coincide con el modelo de Prisma (inglés). Se decidió unificar todo a Inglés.

### 📝 Plan de Migración (Inglés)
Aprovechando el cambio de lógica de **Adeudos**, se realizará un refactor de nombres en:

**Archivos Afectados:**
1.  **`src/modules/clients/schemas.ts`** - Schema principal (source of truth)
2.  **`src/modules/clients/queries/dashboard/get-dashboard-data.ts`** - Query principal del dashboard
3.  **`src/modules/clients/queries/dashboard/get-dashboard-clients-base.ts`** - Query base (también usa el schema)
4.  **`src/modules/clients/components/tables/clients-columns.tsx`** - Definición de columnas
5.  **`src/modules/clients/components/tables/clients-search-filter.tsx`** - Filtro (referencia a `estatusCliente`)
6.  **`src/modules/clients/components/tables/clients-table.tsx`** - Tabla (usa `nombre` y `estatusCliente` para filtros)

**Mapeo de Cambios:**
- [x] `nombre` -> `name`
- [x] `edad` -> `age` (`pathology` se mantiene)
- [x] `paqueteActivo` -> `activePackage` (El string S1, S5... se mantiene igual)
- [x] `sesiones` -> `sessionsDisplay`
- [x] `estatusCliente` -> `clientStatus`
- [x] `estatusPaquete` -> `packageStatus`
- [x] **`adeudo` -> `totalDebt`** (Implementando la lógica de deuda global aquí)
- [x] `siguienteSesion` -> `nextSession`

**✅ Migración Completada (2026-01-27):**
- Build exitoso sin errores de TypeScript
- Todos los archivos afectados actualizados
- Lógica de `totalDebt` implementada (suma de deudas de todos los paquetes)
- Naming unificado a inglés en todo el módulo de clientes

### 🏗️ Fase 3: Estandarización de Arquitectura (Módulos Core)

> **Estrategia:** Aplicar el "Modelo de Oro" (Users) a todos los módulos del proyecto.  
> **Contexto:** Ver `docs/tasks/analysis/type-strategy-analysis.md` para el análisis arquitectónico completo.

---

#### 3.1 Clients (Core) 👥
- [x] **Utils Pattern:** Extraer lógica de negocio (`calculateAge`, `defaults`) a `src/modules/clients/utils.ts`.
- [x] **Strict Schemas:** Separar `ActionSchema` (con ID) de `FormSchema` (Clean UI).
- [x] **Type Safety:** Definir Enums para `Pathology` y `Status` (si aplica).

#### 3.2 Packages (Core) 📦
- [x] **Utils Pattern:** Centralizar lógica de estado (`isExpired`, `progress`) y defaults en `src/modules/packages/utils.ts`.
- [x] **Strict Schemas:** Separar `ActionSchema` vs `FormSchema`.
- [x] **Type Safety:** Unificar Enums de `PackageType` y `Status`.

#### 3.3 Payments (Satélite) 💳 ✅ COMPLETADO
**Objetivo:** Centralizar valores por defecto y verificar validaciones.

- [x] **Utils Pattern:**
  - [x] Crear `src/modules/payments/utils.ts`
  - [x] Migrar `getPaymentDefaults` de `create-payment-dialog.tsx`
  - [x] Migrar `getEditPaymentDefaults` de `edit-payment-dialog.tsx`
  
- [x] **Strict Schemas:**
  - [x] Verificar separación `FormSchema` (UI) vs `ActionSchema` (Server)
  
- [x] **Type Safety:**
  - [x] Verificar uso de Enum para `method` ("Efectivo", "Otro")

- [x] **Mensajes Explícitos:**
  - [x] Mejorar schema `amount` (ya cubierto en 3.5.1)

#### 3.4 Sessions (Satélite) 📅 ✅ COMPLETADO
**Objetivo:** Aplicar patrón completo de Users a Sessions.

- [x] **Utils Pattern:**
  - [x] Crear `src/modules/sessions/utils.ts`
  - [x] Migrar `getSessionDefaults` de `create-session-dialog.tsx`
  - [x] Migrar `getEditSessionDefaults` de `edit-session-dialog.tsx`

- [x] **Strict Schemas:**
  - [x] Verificar separación `FormSchema` (UI) vs `ActionSchema` (Server) (hecho en 3.5.1)

- [x] **Type Safety:**
  - [x] Verificar uso de Enum para `status` ("Pendiente", "Asistida", "Cancelada")

---

#### 3.5 Global Cleanup (Transversal) 🧹

##### 3.5.1 Conversión Numérica (Quick Win - Prioridad Alta) ✅ COMPLETADO
**Objetivo:** Eliminar conversiones manuales redundantes (`Number(...)`) y mejorar mensajes de error.

**Tareas por módulo:**

- [x] **Clients:**
  - [x] Eliminar `Number(age)` de `create-client-dialog.tsx` (línea 51)
  - [x] Actualizar action para aceptar `z.input<>` en lugar de tipo inferido
  - [x] Schema mantiene `z.coerce.number().min(1)` (mensajes explícitos no soportados en Zod v4)

- [x] **Packages:**
  - [x] Eliminar `Number(totalPrice)` de `create-package-dialog.tsx` (línea 68)
  - [x] Eliminar `Number(totalPrice)` de `edit-package-dialog.tsx` (línea 91)
  - [x] Actualizar actions para aceptar `z.input<>` en lugar de tipo inferido

- [x] **Payments:**
  - [x] Eliminar `Number(amount)` de `create-payment-dialog.tsx` (línea 52)
  - [x] Eliminar `Number(amount)` de `edit-payment-dialog.tsx` (línea 79)
  - [x] Actualizar actions para aceptar `z.input<>` en lugar de tipo inferido

- [x] **Verificación Final:**
  - [x] Confirmado que `safeParse` en todas las Actions hace la coerción correctamente
  - [ ] Testing manual de validaciones en UI (campos vacíos, valores inválidos) - **PENDIENTE POR USUARIO**

- [x] **Refactor de Tipos Input (Cleanup):**
  - [x] **Clients:** Exportar `CreateClientActionInput` desde `schemas.ts` y eliminar `z.input<>` inline en action
  - [x] **Packages:** Exportar `CreatePackageActionInput` y `UpdatePackageActionInput` desde `schemas.ts`
  - [x] **Payments:** Exportar `CreatePaymentActionInput` y `UpdatePaymentActionInput` desde `schemas.ts`

##### 3.5.2 Domain Types Unification (Arquitectura - Prioridad Media) ✅ COMPLETADO
**Objetivo:** Eliminar shadowing Zod vs Prisma. Usar Prisma como fuente de verdad para entidades.

- [x] **Users:** (Modelo de Oro) - Verificar UserData type (es Readonly<{...}>).
- [x] **Clients:**
  - [x] Eliminar `clientSchema` de Zod que ocultaba `Prisma.Client`
  - [x] Crear `ClientTableRow` como `Readonly<{...}>` puro
  - [x] Migrar componentes de tabla a `ClientTableRow`

- [x] **Packages:** (Verificado: No había shadowing)
- [x] **Payments:** (Verificado: No había shadowing)
- [x] **Sessions:** (Verificado: No había shadowing)

**Documentación:**
- [x] Actualizar `docs\rules-legacy\rules/schemas.md` para validacion del usuario, con la estrategia final.
- [x] Documentar patrón de `Readonly<>` en rules una vez aprobado en rules-legacy.

##### 3.5.3 Mejora de Schemas (Opcional - Backlog) ✅ COMPLETADO
**Objetivo:** Aplicar mejoras menores de calidad en schemas.

- [x] **Sessions:** Regex de `sessionTime` evaluado y validado como correcto (`^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$`).
- [x] **Global:** Estandarizados mensajes de error ("obligatorio" vs "requerido") en `clients/schemas.ts`.

## 🔧 Deuda Técnica & Optimizaciones (Completado)
- [x] **Users Module:** Verificar comportamiento de Better-Auth ("stale data"). *Resultado: OK (Database sessions).*
- [x] **Data Integrity:** Evaluar el uso de `Readonly<Type>` para DTOs del dominio y `as const`. *Implementado.*
- [x] **UX Improvements:** Implementar validación previa de unicidad de Email en el Service. *Implementado.*
