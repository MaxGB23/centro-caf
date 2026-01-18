# 🎯 Evaluación: Zod Field Errors + Result Pattern

**Fecha:** 2026-01-15  
**Contexto:** Análisis de si implementar `fieldErrors` de Zod en el frontend usando un patrón híbrido Result/Throw

---

---

## 🎯 Recomendación para Centro CAF

### Veredicto: **No implementar ahora, pero documentar para el futuro**
- El proyecto actual ya maneja validacion en cliente y validacion server con error general, aunque no se sepa el campo en concreto, la validacion client-side cubre el 95% de los casos, por lo que no justifica el esfuerzo de implementar `fieldErrors` de Zod.

**Razones:**

1. **Formularios son simples**
   - 5-7 campos máximo
   - Validación client-side ya cubre el 95%
   - Errores de servidor son mayormente "Email duplicado" (1 campo)

2. **React Hook Form ya valida**
   - Los usuarios ven errores antes de enviar al servidor
   - El servidor es "fallback", no la primera línea

3. **Costo vs Beneficio**
   - Refactor: ~10 archivos (actions + dialogs)
   - Beneficio: Marcar 1-2 campos en rojo en lugar de toast
   - **No justifica el esfuerzo**

### Cuándo Reconsiderar

Implementa `fieldErrors` si:
- ✅ Agregas formularios con >10 campos
- ✅ Tienes validaciones asíncronas complejas (ej: wizard multi-paso)
- ✅ El equipo crece y necesitas estandarizar manejo de errores
- ✅ Migras a un sistema de permisos granular por campo



## 📋 La Feature Propuesta

### Concepto Original
Retornar errores específicos de Zod por campo para que el frontend pueda marcar inputs individuales en rojo:

```typescript
// Server retorna
{ 
  success: false, 
  error: "VALIDATION_ERROR",
  fieldErrors: { 
    email: ["Email inválido"],
    age: ["Debe ser mayor a 0"]
  }
}

// Frontend aplica
form.setError("email", { message: "Email inválido" });
form.setError("age", { message: "Debe ser mayor a 0" });
```

---

## 🔍 Análisis de Viabilidad

### ¿Cuándo tiene sentido esta feature?

#### ✅ Casos donde SÍ vale la pena

1. **Formularios Complejos con Validación Asíncrona**
   ```typescript
   // Ejemplo: Registro de usuario con validaciones de negocio
   - Email único (requiere DB check)
   - Username único (requiere DB check)
   - Edad mínima (validación simple)
   ```
   **Por qué:** El usuario ve exactamente qué campo falló en el servidor.

2. **Validaciones que Solo el Servidor Puede Hacer**
   ```typescript
   // Ejemplo: Crear paquete
   - Cliente tiene paquete activo (requiere DB)
   - Límite de sesiones alcanzado (requiere DB)
   ```
   **Por qué:** El cliente no puede validar esto, solo el servidor.

3. **Formularios Multi-Paso**
   Si el servidor valida un paso completo y necesitas mostrar errores en múltiples campos.

#### ❌ Casos donde NO vale la pena

1. **Tu Proyecto Actual (Centro CAF)**
   - Ya tienes validación client-side con React Hook Form
   - Los errores de servidor son mayormente "Email duplicado" (1 campo)
   - Formularios simples (5-7 campos máximo)

2. **Validaciones Simples**
   Si Zod solo valida tipos básicos (string, number), el cliente ya lo hace.

3. **Acciones sin Formulario**
   Delete, toggle status, etc. no tienen "fields".

---

## 🏗️ Propuesta de Implementación Híbrida

### Opción A: Result Pattern Solo para Validaciones (Recomendado)

Usa Result SOLO cuando necesites retornar `fieldErrors`, mantén throw para el resto.

```typescript
// src/core/actions/validated-action.ts
type ValidationResult<T> = 
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: ZodFieldErrors };

export function validatedAction<TInput, TOutput>(
  schema: z.Schema<TInput>,
  handler: (data: TInput) => Promise<TOutput>
) {
  return async (rawData: unknown): Promise<ValidationResult<TOutput>> => {
    // 1. Validación Zod
    const result = schema.safeParse(rawData);
    if (!result.success) {
      return {
        success: false,
        error: "VALIDATION_ERROR",
        fieldErrors: result.error.flatten().fieldErrors
      };
    }

    // 2. Ejecución (aquí SÍ usamos throw para errores de negocio)
    try {
      const data = await handler(result.data);
      return { success: true, data };
    } catch (error) {
      // Errores de negocio (email duplicado, etc.) → throw
      throw mapActionError(error);
    }
  };
}
```

**Uso:**
```typescript
// Server Action
export const createUser = validatedAction(
  createUserSchema,
  async (data) => {
    // Si email duplicado, esto lanza (500)
    const user = await prisma.user.create({ data });
    return user;
  }
);

// Cliente
const result = await createUser(formData);
if (!result.success) {
  if (result.fieldErrors) {
    // Marcar campos en rojo
    Object.entries(result.fieldErrors).forEach(([field, errors]) => {
      form.setError(field, { message: errors[0] });
    });
  }
  return;
}
// Si llegó aquí, result.success === true
toast.success("Usuario creado");
```

**Ventajas:**
- ✅ Validaciones Zod → Result (sin 500)
- ✅ Errores de negocio → Throw (con 500, como debe ser)
- ✅ No refactorizas todo, solo acciones con formularios complejos

---

### Opción B: Mantener Status Quo (Más Simple)

No implementar `fieldErrors`, confiar en validación client-side.

```typescript
// Server (actual)
export async function createUser(data: Input) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error("VALIDATION_ERROR"); // ← Generic
  }
  // ...
}

// Cliente (actual)
try {
  await createUser(formData);
  toast.success("Creado");
} catch (error: any) {
  toast.error(error.message); // "Datos inválidos"
}
```

**Ventajas:**
- ✅ Simple, ya funciona
- ✅ React Hook Form valida client-side de todas formas
- ✅ Cero refactor

**Desventajas:**
- ❌ Si el servidor rechaza un campo, el usuario no sabe cuál

---

## 📊 Comparativa de Implementación

| Aspecto | Opción A (Híbrido) | Opción B (Status Quo) |
|:---|:---|:---|
| **Complejidad** | Media (wrapper + tipos) | Baja (ya existe) |
| **UX** | Excelente (errores por campo) | Buena (toast genérico) |
| **Refactor** | Solo formularios complejos | Ninguno |
| **Mantenimiento** | Medio (dos patrones) | Bajo (un patrón) |
| **Type Safety** | Alta (Result fuerza manejo) | Media (try/catch manual) |

---

## 🛠️ Implementación Futura (Si Decides Hacerlo)

### Fase 1: Crear Wrapper (1 archivo)
```typescript
// src/core/actions/validated-action.ts
export function validatedAction<TInput, TOutput>(
  schema: z.Schema<TInput>,
  handler: (data: TInput) => Promise<TOutput>
): (data: unknown) => Promise<ValidationResult<TOutput>> {
  // Implementación de Opción A
}
```

### Fase 2: Migrar Gradualmente
Empieza con el formulario más complejo (ej: `create-user-dialog.tsx`).

### Fase 3: Crear Hook Helper
```typescript
// src/shared/hooks/use-validated-action.ts
export function useValidatedAction<T>(
  action: (data: unknown) => Promise<ValidationResult<T>>
) {
  return async (data: unknown, form: UseFormReturn) => {
    const result = await action(data);
    if (!result.success) {
      if (result.fieldErrors) {
        Object.entries(result.fieldErrors).forEach(([field, errors]) => {
          form.setError(field as any, { message: errors[0] });
        });
      } else {
        toast.error(result.error);
      }
      return null;
    }
    return result.data;
  };
}
```

---

## 📝 Conclusión

### Para Ahora
**No implementes `fieldErrors`.** Tu arquitectura actual es apropiada para la escala del proyecto.

### Para el Futuro
Si el proyecto crece y los formularios se vuelven más complejos, la **Opción A (Híbrido)** es el camino correcto:
- Result para validaciones Zod
- Throw para errores de negocio
- Mejor UX sin sacrificar debugging

### Documentación
Este archivo sirve como **blueprint** para cuando llegue ese momento. No es urgente, pero está bien pensado.

---

## 🎓 Lección Clave

**No todas las "best practices" aplican a todos los proyectos.**

`fieldErrors` es excelente para:
- Formularios complejos (>10 campos)
- Validaciones asíncronas pesadas
- Sistemas enterprise

Es **over-engineering** para:
- Formularios simples (tu caso)
- Validación client-side robusta (ya tienes)
- Equipos pequeños con prioridades de features

**Mantén la simplicidad hasta que el dolor justifique la complejidad.**
