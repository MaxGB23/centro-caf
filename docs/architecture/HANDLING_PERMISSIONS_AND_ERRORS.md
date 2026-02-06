# 🛡️ Manejo de Permisos y Errores en Server Actions

## 1. El Problema Actual

Actualmente, el sistema de validación de permisos en Server Actions presenta un comportamiento agresivo que afecta la Experiencia de Usuario (UX) cuando se usa la directiva `throw` fuera de un contexto controlado.

### Análisis del Código

En `src/modules/clients/actions/create-client.ts`:

```typescript
export async function createClient(data: CreateClientActionInput): Promise<ActionResult<Client>> {
  // 💥 PROBLEMA: Esta línea lanza un error fuera del bloque try/catch
  await validateEditorOrAdmin(); 

  const result = createClientFormSchema.safeParse(data);
  // ...
  try {
     // ... lógica de creación
  } catch (error) {
     return handleActionError(error);
  }
}
```

En `src/core/auth/guards.ts`:
```typescript
if (!allowed.includes(role)) {
  throw new ForbiddenError(); // Lanza una excepción
}
```

### Por qué ocurre el "Error Boundary"
1. **Ejecución fuera de control**: Al ejecutar `await validateEditorOrAdmin()` fuera del bloque `try/catch`, la excepción `ForbiddenError` sube directamente por la pila de llamadas.
2. **Next.js Error Handling**: Next.js captura las excepciones no controladas en las Server Actions y puede renderizar el `error.tsx` (Error Boundary), rompiendo la UI.

---

## 2. Decisión Arquitectónica: ¿Excepciones vs Reglas de Negocio?

Surge la duda: **¿Los fallos de permisos deben lanzarse (`throw`) o retornarse como resultado?**

> **Definición de Términos:**
> - **Excepción (`throw`)**: Interrupción inmediata del flujo. Semántica de "Algo impide continuar".
> - **Resultado (`return { success: false }`)**: Flujo alternativo esperado. Semántica de "Validación fallida".

### Comparativa para este Proyecto

| Estrategia | Ejemplo de Uso | Pros | Contras |
| :--- | :--- | :--- | :--- |
| **A. Guards como Excepciones** (Actual) | `await validateAdmin();` | ✅ Código limpio (1 línea).<br>✅ "Fail-safe" por defecto.<br>✅ Fácil de usar en funciones profundas. | 🔴 Requiere `try/catch` obligatorio.<br>🔴 Riesgo de crash si se olvida el catch. |
| **B. Guards como Resultados** (Functional) | `const auth = await validateAdmin();`<br>`if (!auth.success) return auth;` | ✅ Explícito y seguro (Type-safe).<br>✅ Sin "flujos ocultos".<br>✅ Alineado con `safeParse`. | 🔴 Verbosidad alta (Boilerplate).<br>🔴 Ensucia el código principal de la Action. |

### 🔍 Veredicto: Mantener "Guards como Excepciones" (Controlado)

Aunque el proyecto se mueve hacia "Resultados predecibles" (ActionResults) para reglas de negocio (ej: saldo insuficiente, nombre duplicado), **la Autenticación/Autorización es una Pre-condición**.

**Recomendación**:
Mantener los Guards lanzando excepciones (`ForbiddenError`), **PERO** convertirlas a `Result Objects` en la capa de frontera de la Action. Esto ofrece lo mejor de los dos mundos: **DX limpia para el desarrollador** (Guards simples) y **UX limpia para el usuario** (Toasts/Mensajes).

---

## 3. Implementación Propuesta (Backend)

### Patrón Correcto: Try/Catch Wrapper
Mover las guardas **dentro** del bloque `try/catch`.

```typescript
export async function createClient(data: CreateClientActionInput): Promise<ActionResult<Client>> {
  // 1. Validación de Input (Sincrona, barata)
  const result = createClientFormSchema.safeParse(data);
  if (!result.success) { 
     return { success: false, code: "VALIDATION_ERROR", error: "..." }; 
  }

  try {
    // 2. 🛡️ Guardas (Dentro del Try)
    // Lanzan ForbiddenError, que es capturado abajo.
    await validateEditorOrAdmin(); 

    // 3. Lógica de negocio
    const { name } = result.data;
    // ... db operations ...

    return { success: true, data: client };

  } catch (error) {
    // 4. Adaptador Central
    // Convierte: ForbiddenError (Exception) -> { success: false, code: 'FORBIDDEN' } (Result)
    return handleActionError(error);
  }
}
```

### Requisitos en `handleActionError` y `error-mapping`
Asegurarse que `mapToAppError` maneje explícitamente los errores de los guards (ya está implementado):

```typescript
// src/core/errors/error-mapping.ts
if (error instanceof ForbiddenError) {
  return { code: "FORBIDDEN", message: error.message };
}
```

---

## 4. Estrategia de UX (Frontend)

**Decisión: Modo "Showcase" (UI Visible)**

Para permitir que los usuarios con rol `Viewer` aprecien el sistema completo, **mantendremos los botones y acciones visibles**, incluso si no tienen permisos.

1.  **Visibilidad**: No ocultar botones de Crear/Editar/Eliminar.
2.  **Feedback**: Cuando un usuario sin permisos intente una acción:
    *   La Server Action rechazará la petición (`ForbiddenError`).
    *   `handleActionError` retornará `{ success: false, code: "FORBIDDEN" }`.
    *   El Frontend mostrará un **Toast de Error** inforamtivo: _"No tienes permisos para realizar esta acción"_.

Esto evita "huecos" en la interfaz y permite demostraciones del producto completo sin riesgos de seguridad.

---

## 5. Resumen de Reglas

1.  **Guards (`validate*`)**: Siguen usando `throw` (`ForbiddenError`) para mantener las Actions limpias.
2.  **Actions**: **SIEMPRE** envuelven los llamadas a guards (`await validate...`) dentro del bloque `try/catch`.
3.  **Inputs**: Usan `safeParse` (Result pattern) antes del try/catch para fallar rápido por validación.
4.  **UI**: Mantiene la interfaz visible. Confía en el Toast de error para feedback de seguridad.
