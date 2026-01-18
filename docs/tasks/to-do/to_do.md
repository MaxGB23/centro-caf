# 📝 Backlog & Roadmap Técnico

## 🏗️ Arquitectura & Errores (Result Pattern)

> **Contexto:** Definido en `PROPUESTA_NEG_VS_TEC.md`. Separación estricta entre errores de negocio (Resultados) y técnicos (Excepciones).

## 🏗️ Arquitectura & Errores (Result Pattern)

> **Contexto:** Definido en `PROPUESTA_NEG_VS_TEC.md`. Separación estricta entre errores de negocio (Resultados) y técnicos (Excepciones).

### 📋 Fase 1: Core de Negocio (Prioridad Alta)
Refactorizar estos módulos primero para validar la arquitectura en flujos de alto uso.
- [ ] **Clients:** Migrar acciones a `ActionResult` (`return { success: false }`).
- [ ] **Payments:** Migrar acciones.
- [ ] **Sessions:** Migrar acciones.
- [ ] **Packages (Asignaciones):** Migrar acciones.

### 📋 Fase 2: Módulos Administrativos (Prioridad Baja)
Estos módulos son más complejos o de uso interno, se migrarán al final una vez estabilizada la Fase 1.
- [ ] **Users (Admin):** Refactorizar como "Modelo de Oro" para administración.
- [ ] **Package Definitions (Futuro):** *Pendiente de implementación*. Heredará la estructura pulida de `Users`.

### 📂 Estrategia de Archivos de Errores
Plan para limpiar la dispersión actual de definiciones de error.

**Objetivo:** Unificar en `src/core/errors/*` y eliminar redundancia en `src/core/auth/*`.

1.  **`src/core/errors/error-codes.ts`**: ✅ **Mantener**. Fuente única de verdad para constantes de negocio (`APP_ERROR_CODES`).
2.  **`src/core/errors/app-errors.ts`**: 🔄 **Renombrar a `error-messages.ts`**. Mejor semántica (_Codes_ vs _Messages_). Mapeo de constantes a mensajes legibles (Español).
3.  **`src/core/errors/error-mapping.ts`**: ⚠️ **Refactorizar**. Simplificar lógica. Debe servir solo para traducir códigos a texto (`getErrorMessage`), eliminando lógica compleja de mapeo de excepciones.
4.  **`src/core/auth/auth-errors.ts`** & **`src/core/auth/errors.ts`**: 🗑️ **Deprecar/Fusionar**.
    *   Mover códigos específicos de Auth a `error-codes.ts`.
    *   Mover mensajes a `app-errors.ts`.
    *   Eliminar los archivos originales para evitar tener dos fuentes de verdad.

--- 

## 🎨 UX & Feedback (Toasts)

> **Contexto:** Definido en `ABSTRACCION_TOAST.md`.

### 📋 Tareas Pendientes
- [ ] **Eliminar Deuda Técnica:** Borrar `src/core/auth/auth-toasts.ts`.
- [ ] **Migrar Login:** Refactorizar `LoginForm` para usar `toast` nativo (sin wrappers intermedios).
