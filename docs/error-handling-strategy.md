# Estrategia de Manejo de Errores

Este documento describe la estrategia actual de manejo de errores en la aplicación, diferenciando claramente entre **Errores de Negocio** (esperados por el usuario) y **Errores del Sistema** (críticos/inesperados).

---

## 1. Clasificación de Errores

### A. Errores de Negocio (Business Errors)
Son situaciones esperadas donde el usuario puede corregir la acción. No se consideran fallos del sistema.

*   **Ejemplos:** Campos inválidos, registros duplicados, reglas de negocio no cumplidas (ej. "Paquete inactivo"), recursos no encontrados por ID.
*   **Comportamiento:**
    *   **NO LANZAN EXCEPCIONES (`throw`)**.
    *   Retornan un objeto `ActionResult` con `success: false`.
    *   El mensaje es amigable y específico para el contexto del usuario.
    *   Se muestran en la UI mediante **Toasts**.

### B. Errores del Sistema / Mayores (System Errors)
Son fallos críticos, problemas de seguridad o bugs que impiden el funcionamiento normal.

*   **Ejemplos:** Fallo de conexión a DB, intento de acceso sin permisos (Auth), bugs de código.
*   **Comportamiento:**
    *   **SE LANZAN (`throw`)**.
    *   Interrumpen el flujo normal de ejecución.
    *   Son capturados por:
        1.  `handleActionError` (si ocurren dentro de una Server Action).
        2.  `error.tsx` (Error Boundary) (si ocurren en renderizado o escapan la acción).

---

## 2. Implementación por Capa

### Guards (`src/core/auth/guards.ts`)
Los Guards son la primera línea de defensa y manejan **Errores del Sistema/Seguridad**.

*   **Acción:** Siempre usan `throw`.
*   **Tipos:** `UnauthorizedError`, `ForbiddenError`.
*   **Por qué:** Un fallo de autenticación no es un "resultado de negocio", es un intento de acceso inválido que debe detenerse inmediatamente.

```typescript
// ✅ Correcto en Guards
if (ctx.user.role !== "Admin") {
  throw new ForbiddenError(); // Se captura en error.tsx o handleActionError
}
```

### Server Actions (`src/modules/*/actions/*.ts`)
Las Actions orquestan la lógica y deciden cómo responder.

*   **Validaciones y Lógica de Negocio:** Retornan el objeto de error manualmente.
*   **Bloque Try/Catch:** Envuelve toda la ejecución para capturar Errores del Sistema inesperados y Guards.

```typescript
// ✅ Patrón Actual en Actions
export async function myAction(input) {
  // 1. Validaciones de Negocio -> Return manual
  if (!isValid) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR), // Mensaje contextual
    };
  }

  try {
    // 2. Guards -> Throw implícito
    await validateAdmin();

    // 3. Lógica exitosa
    return { success: true, data: ... };

  } catch (error) {
    // 4. Captura de errores mayores (DB, Auth, Bugs)
    return handleActionError(error);
  }
}

### Regla de Oro: Uso de `getErrorMessage`
Para mantener consistencia y facilitar la internacionalización/mantenimiento:

1.  **Por defecto:** Siempre usa `getErrorMessage(CODE)`.
    ```typescript
    error: getErrorMessage(APP_ERROR_CODES.CLIENT_NOT_FOUND)
    ```
2.  **Excepción:** Solo usa strings directos cuando el error requiere **contexto dinámico** que el mapa estático no puede proveer (ej. nombres de variables, IDs específicos).
    ```typescript
    // Permitido porque incluye variable dinámica '${packageType}'
    error: `El tipo de paquete '${packageType}' no existe.` 
    ```
```

### UI Components (`dialogs`, `forms`)
El frontend solo reacciona al resultado de la acción.

*   **Éxito:** Cierra dialogs, limpia formularios, muestra toast de éxito.
*   **Error (`!result.success`):** Muestra el mensaje `result.error` en un toast de error. No redirige ni crashea.

```tsx
// ✅ Consumo en Componente
const result = await createPackage({...});

if (!result.success) {
  // El usuario recibe contexto inmediato
  toast.error(result.error); 
  return;
}
```

---

## 3. Recomendaciones y Mejoras

Aunque la estrategia actual es sólida y consistente, aquí hay algunas sugerencias para reducir la repetición de código (boilerplate) sin cambiar la filosofía de "no throw en negocio".

### A. Helper de Retorno de Error
En lugar de escribir el objeto `{ success: false, ... }` repetidamente, podrías usar un helper simple para estandarizar la respuesta.

**Propuesta:** `returnActionError(code, dynamicMessage?)`

```typescript
// Antes
if (!definition) {
  return {
    success: false,
    code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
    error: `El paquete '${packageType}' no existe.`,
  };
}

// Después (Sugerido)
if (!definition) {
  return actionError(APP_ERROR_CODES.PACKAGE_NOT_FOUND, `El paquete '${packageType}' no existe.`);
}
```

### B. Centralización de Mensajes Dinámicos
Actualmente, `error-mapping.ts` traduce códigos estáticos muy bien. Sin embargo, para mensajes dinámicos (ej. `"El paquete X está inactivo"`), se están "quemando" strings en las acciones.

**Sugerencia:** Si un error es muy común, agrégalo a `APP_ERRORS_ES` con un formato genérico (ej. "El paquete seleccionado está inactivo") para reutilizarlo, en lugar de concatenar strings manualmente en cada acción.
