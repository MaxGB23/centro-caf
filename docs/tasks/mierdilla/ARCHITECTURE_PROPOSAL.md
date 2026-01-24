# Propuesta de Estandarización de Arquitectura: Server Actions

**Fecha:** 2026-01-14
**Estado:** Propuesta

Este documento define el patrón arquitectónico único recomendado para todos los módulos del proyecto (`src/modules/*`), basándose en las lecciones aprendidas del módulo `users` y las refactorizaciones recientes.

## 1. El Patrón Estándar ("The Project Standard")

### A. Autorización y Contexto
Seguir estrictamente la regla de separabilidad definida en `security.md`:

*   **Caso A: Solo Permisos (90% de los casos)**
    *   **Uso:** Validar que el usuario sea Admin/Editor, sin necesitar su ID para lógica de negocio.
    *   **Patrón:** Llamada directa al guard al inicio.
    *   **Ejemplo:**
        ```typescript
        export async function createClient(data: ...) {
          await validateEditorOrAdmin(); // 🛑 Stop here if invalid
          // ... lógica
        }
        ```

*   **Caso B: Contexto de Usuario (10% de los casos)**
    *   **Uso:** Auditoría (`createdBy`), validación de propiedad ("mi perfil"), o lógica dependiente del rol específico.
    *   **Patrón:** Wrapper `action-utils`.
    *   **Ejemplo:**
        ```typescript
        export async function deleteUser(id: string) {
          return adminAction(async ({ user }) => { // 🛡️ Wrapper provides context
             if (user.id === id) throw new Error(APP_ERROR_CODES.CANNOT_DELETE_SELF);
             // ...
          });
        }
        ```

### B. Manejo de Errores
*   **Principio:** "Let it crash (or bubble)".
*   **Regla:** Prohibido el uso de `try/catch` genéricos que envuelvan toda la función solo para loguear y lanzar un error genérico ("Error al guardar").
*   **Excepción:** `try/catch` específicos para capturar errores de Prisma conocidos (ej. Unique Constraint) y relanzarlos como `APP_ERROR_CODES`.

### C. Retornos (Return Types)
*   **Create / Update**: Retornar el objeto creado/actualizado (`Prisma Model`).
    *   *Razón:* Útil para actualizar estados locales o caches sin re-fetching.
*   **Delete**: Retornar `void`.
    *   *Razón:* El éxito es implícito (promesa resuelta). No hay datos que devolver.
*   **Casos Complejos**: Si se requieren advertencias (warnings) junto con éxito, usar una estructura explícita, pero mantenerlo como excepción, no regla.
    *   Ejemplo: `{ data: Model, warning?: string }`.

---

## 2. Análisis Comparativo

### Pros del Estándar Propuesto
1.  **Simplicidad**: Menos código boilerplate (menos `try/catch` redundantes).
2.  **Traza de Errores**: Al no enmascarar errores, BugsSnag/Sentry/Logs reportarán la línea exacta y la causa real (ej. "Database timeout") en lugar de "Error genérico".
3.  **Consistencia UI**: El cliente siempre espera una Promesa. Si falla, el `toast` muestra el error. Si tiene éxito, procede.
4.  **Performance**: Evita overhead innecesario de wrappers cuando no se usan.

### Contras
1.  **Divergencia en UI**: El cliente debe estar preparado para recibir el objeto (en create/update) o nada (en delete). No puede esperar siempre `{ success: true }`.
2.  **Disciplina**: Requiere que los desarrolladores conozcan los códigos de error (`APP_ERROR_CODES`) en lugar de escribir strings al vuelo.

---

## 3. Plan de Implementación (Hoja de Ruta)

Para llevar todo el proyecto al estándar:

### Fase 1: Estandarización de Retornos (Rápido)
Ajustar los actions existentes (`users` incluidos) para que sigan el patrón de retornos:
- [ ] `create-user`: Cambiar retorno `{ success: true }` -> `void` (o devolver usuario creado si es útil).
- [ ] `update-user`: Mantener soporte para warnings, pero estandarizar el caso base.
- [ ] Modulos refactorizados (`clients`, `packages`, etc.): Ya cumplen el patrón de retorno y error.

### Fase 2: Limpieza de Wrappers en `Users`
El módulo `users` usa `adminAction` en casi todo. Evaluar caso por caso:
- [ ] ¿`createUser` necesita el contexto `user`?
    - Si usa `createdBy`, conservar wrapper.
    - Si no, cambiar a `await validateAdmin()`.

### Fase 3: Adopción de Códigos de Error
- [ ] Reemplazar todos los `throw new Error("Texto harcodeado")` en los módulos `clients`, `packages`, etc., por `APP_ERROR_CODES` definidos.

## Resumen para el Equipo
> "Nuestras Server Actions son promesas que devuelven datos puros. Si fallan, lanzan errores tipados. No usamos wrappers innecesarios ni capturamos errores si no podemos arreglarlos ahí mismo."
