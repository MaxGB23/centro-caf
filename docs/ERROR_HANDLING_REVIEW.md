# Error Handling Review: User Deletion

Fecha: 2026-01-13
Contexto: Análisis del módulo de Usuarios (`delete-user.ts` y `delete-user-dialog.tsx`)

## 1. Problema Actual
El análisis del código revela desviaciones significativas respecto a las reglas de arquitectura definidas en `rules/error-handling.md`:

1.  **Violación de Reglas de Architecture**:
    - Se utiliza el patrón de retorno `{ success: boolean, error: string }` dentro de una Server Action.
    - La regla `rules/error-handling.md` establece explícitamente:
        > **❌ Prohibited**: Return `{ error, success }`, `try/catch` inside action.
        > **✅ Mandatory**: `throw new Error("Message")`.

2.  **Centralización Excesiva (Anti-pattern "God Object")**:
    - Se está utilizando `mapAuthError` y `auth-errors.ts` para manejar errores puramente administrativos o de dominio (ej. `CANNOT_DELETE_SELF`, errores de Prisma, futuros errores de Paquetes).
    - Esto convierte a `auth-errors.ts` en un vertedero global, acoplando dominios no relacionados.

3.  **Fragmentación en el Cliente**:
    - El componente `delete-user-dialog.tsx` debe manejar dos flujos de error distintos:
        - Errores lógicos (`if (!result.success)`)
        - Errores de red/sistema (`catch`)
    - Esto duplica la lógica de notificación (`toast.error`) y dificulta la lectura.

## 2. Objetivo
El objetivo del refactor es:
1.  **Estandarizar** el flujo de errores: Usar `throw` en el servidor y procesar todo en un único `catch` en el cliente.
2.  **Desacoplar**: Mover los errores de dominio fuera de `auth-errors.ts` hacia sus respectivos módulos o un manejador genérico de aplicación.
3.  **Simplificar**: Reducir la complejidad ciclomática de los componentes de UI.

## 3. Propuestas de Mejora

### Propuesta A: Cumplimiento Estricto (Recomendada)
Modificar la Server Action para que lance errores (`throw`) y el componente para que capture todo en un bloque `try/catch`.

**Implementación:**
- **Server:** Eliminar `try/catch` interno. Usar `throw new Error(APP_ERROR_CODES.X)`.
- **Client:** Un solo bloque `try/catch` en `onDelete`. Usar un mapper genérico (ej. `getAppErrorMessage(err.message)`).

**Pros:**
- ✅ Cumple 100% con `rules/error-handling.md`.
- Código cliente más limpio (happy path lineal sin `else`).
- Centraliza la lógica de "mostrar error al usuario" en un solo punto del componente.
- Facilita la integración con herramientas de monitoreo (Sentry, etc.) que rastrean excepciones no capturadas.

**Contras:**
- Requiere editar dos archivos (Action y Componente) simultáneamente.

### Propuesta B: Formalizar Patrón Result (Typed)
Mantener el retorno de objetos pero tiparlos estrictamente (ej. `Promise<Result<void, AppError>>`).

**Pros:**
- Tipado fuerte en TypeScript.
- Obliga a manejar el error explícitamente antes de usar los datos.

**Contras:**
- ❌ Sigue violando la regla explícita del proyecto ("Prohibited: Return { error, success }").
- Añade boilerplate y complejidad de tipos.
- No resuelve el problema del "God Object" en los mappers de errores.

### Propuesta C: Status Quo (No hacer nada)
Dejar el código como está.

**Pros:**
- Costo cero inmediato.

**Contras:**
- Acumulación de deuda técnica.
- Inconsistencia: Nuevos desarrolladores no sabrán si seguir las reglas (`md`) o el código existente.
- Mantenimiento difícil de `auth-errors.ts` a largo plazo.

## 4. Conclusión
Se recomienda encarecidamente adoptar la **Propuesta A**.

Al hacerlo:
1.  Se respeta la arquitectura "Server Action" nativa de Next.js (que se basa en promesas rechazadas para errores).
2.  Se limpia `auth-errors.ts` de responsabilidades ajenas.
3.  Se simplifica la lectura del componente de UI.
