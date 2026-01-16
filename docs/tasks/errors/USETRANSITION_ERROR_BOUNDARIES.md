# 🔄 useTransition + Error Boundaries: Guía de Integración

**Fecha:** 2026-01-15  
**Objetivo:** Explicar cómo `useTransition` interactúa con Error Boundaries y cómo asegurar que tu implementación funcione correctamente

---

## ⚠️ El Problema: useTransition NO Lanza a Error Boundaries

### Comportamiento Crítico

**`useTransition` captura errores internamente y NO los propaga a Error Boundaries.**

```typescript
// ❌ ESTO NO ACTIVARÁ EL ERROR BOUNDARY
const [isPending, startTransition] = useTransition();

startTransition(async () => {
  await createUser(data); // Si esto falla, el Error Boundary NO lo atrapa
});
```

**Por qué:**
- `useTransition` está diseñado para transiciones de UI no bloqueantes
- Los errores dentro de `startTransition` se "tragan" silenciosamente
- Esto es intencional para evitar que errores de red/servidor rompan la UI

---

## ✅ La Solución: Manejo Explícito de Errores

### Patrón Correcto (Tu Implementación Actual)

```typescript
// ✅ CORRECTO: Manejo explícito con try/catch
const [isPending, startTransition] = useTransition();

function onSubmit(values: FormValues) {
  startTransition(async () => {
    try {
      await createUser(values);
      toast.success("Usuario creado");
      form.reset();
      setOpen(false);
    } catch (error: any) {
      // 👈 Esto captura el error ANTES de que se pierda
      toast.error(error.message);
    }
  });
}
```

**Por qué funciona:**
- ✅ El `try/catch` captura el error de la Server Action
- ✅ Muestras el error al usuario con toast
- ✅ El Error Boundary queda como red de seguridad para errores de renderizado

---

## 🎯 Cuándo el Error Boundary SÍ Funciona

### Errores que SÍ Atrapa

1. **Errores de Renderizado en Client Components**
   ```typescript
   function MyComponent() {
     const data = null;
     return <div>{data.name}</div>; // ← Error Boundary lo atrapa
   }
   ```

2. **Errores en useEffect**
   ```typescript
   useEffect(() => {
     throw new Error("Boom"); // ← Error Boundary lo atrapa
   }, []);
   ```

3. **Errores en Event Handlers (sin useTransition)**
   ```typescript
   function handleClick() {
     throw new Error("Boom"); // ← Error Boundary lo atrapa
   }
   ```

### Errores que NO Atrapa

1. **Errores dentro de `useTransition`**
   ```typescript
   startTransition(async () => {
     throw new Error("Boom"); // ❌ NO lo atrapa
   });
   ```

2. **Errores en Server Actions (sin try/catch)**
   ```typescript
   startTransition(async () => {
     await serverAction(); // ❌ Si falla, NO lo atrapa
   });
   ```

3. **Errores Asíncronos sin await**
   ```typescript
   Promise.reject("Boom"); // ❌ NO lo atrapa
   ```

---

## 🏗️ Arquitectura Recomendada (Tu Caso)

### Estrategia de Dos Capas

```
┌─────────────────────────────────────────┐
│  Error Boundary (error.tsx)            │  ← Capa 1: Errores de Renderizado
│  - Errores de componentes               │
│  - Bugs inesperados en UI               │
└─────────────────────────────────────────┘
              ↓
┌─────────────────────────────────────────┐
│  try/catch en useTransition             │  ← Capa 2: Errores de Server Actions
│  - Validaciones fallidas                │
│  - Errores de negocio                   │
│  - Errores de red                       │
└─────────────────────────────────────────┘
```

### Implementación Completa

```typescript
// src/modules/users/components/dialogs/create-user-dialog.tsx
'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { createUser } from '../../actions/create-user';

export function CreateUserDialog() {
  const [isPending, startTransition] = useTransition();

  function onSubmit(values: FormValues) {
    startTransition(async () => {
      try {
        // ✅ Capa 2: Manejo de errores de Server Action
        await createUser(values);
        toast.success("Usuario creado con éxito");
        form.reset();
        setOpen(false);
      } catch (error: any) {
        // Errores de validación, negocio, DB, etc.
        toast.error(error.message);
      }
    });
  }

  // ✅ Capa 1: Si este componente falla al renderizar, Error Boundary lo atrapa
  return (
    <Dialog>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {/* ... */}
      </form>
    </Dialog>
  );
}
```

---

## 🔍 Casos Especiales

### Caso 1: Quieres que un Error de Server Action Active el Error Boundary

Si por alguna razón quieres que un error específico rompa la UI (muy raro), puedes re-lanzarlo fuera de `useTransition`:

```typescript
const [isPending, startTransition] = useTransition();
const [criticalError, setCriticalError] = useState<Error | null>(null);

if (criticalError) {
  throw criticalError; // ← Esto SÍ activa el Error Boundary
}

function onSubmit(values: FormValues) {
  startTransition(async () => {
    try {
      await createUser(values);
    } catch (error: any) {
      if (error.message === 'CRITICAL_SYSTEM_ERROR') {
        setCriticalError(error); // ← Lanza fuera de useTransition
      } else {
        toast.error(error.message); // ← Manejo normal
      }
    }
  });
}
```

**Cuándo usar:** Casi nunca. Solo para errores que indican que la app está rota.

### Caso 2: Logging de Errores

Puedes combinar ambas capas para logging:

```typescript
try {
  await createUser(values);
  toast.success("Creado");
} catch (error: any) {
  // Log para monitoreo (Sentry, LogRocket, etc.)
  console.error('🔴 Error en createUser:', {
    action: 'createUser',
    error: error.message,
    timestamp: new Date().toISOString(),
  });
  
  toast.error(error.message);
}
```

---

## 📋 Checklist de Integración

### ✅ Tu Implementación Actual (Correcta)

- [x] Usas `useTransition` para Server Actions
- [x] Tienes `try/catch` dentro de `startTransition`
- [x] Muestras errores con `toast.error(error.message)`
- [x] Tienes Error Boundary global (`error.tsx`)

### ✅ Mejoras Opcionales

- [ ] Agregar logging de errores en el catch
- [ ] Crear hook personalizado para unificar el patrón
- [ ] Agregar Error Boundaries granulares por sección (opcional)

---

## 🛠️ Hook Personalizado (Opcional)

Si quieres estandarizar el patrón, puedes crear un hook:

```typescript
// src/shared/hooks/use-server-action.ts
import { useTransition } from 'react';
import { toast } from 'sonner';

export function useServerAction<T extends any[], R>(
  action: (...args: T) => Promise<R>,
  options?: {
    onSuccess?: (data: R) => void;
    onError?: (error: Error) => void;
    successMessage?: string;
  }
) {
  const [isPending, startTransition] = useTransition();

  const execute = (...args: T) => {
    startTransition(async () => {
      try {
        const result = await action(...args);
        
        if (options?.successMessage) {
          toast.success(options.successMessage);
        }
        
        options?.onSuccess?.(result);
      } catch (error: any) {
        console.error('🔴 Server Action Error:', error);
        toast.error(error.message);
        options?.onError?.(error);
      }
    });
  };

  return { execute, isPending };
}
```

**Uso:**
```typescript
const { execute, isPending } = useServerAction(createUser, {
  successMessage: "Usuario creado",
  onSuccess: () => {
    form.reset();
    setOpen(false);
  }
});

function onSubmit(values: FormValues) {
  execute(values);
}
```

---

## 🎓 Conclusión

### Tu Implementación Actual es CORRECTA ✅

**No necesitas cambiar nada.** Tu patrón de:
```typescript
startTransition(async () => {
  try {
    await serverAction();
    toast.success();
  } catch (error: any) {
    toast.error(error.message);
  }
});
```

Es exactamente el patrón recomendado por el equipo de React/Next.js.

### Roles Claros

| Componente | Responsabilidad |
|:---|:---|
| **Error Boundary** | Errores de renderizado, bugs inesperados en UI |
| **try/catch en useTransition** | Errores de Server Actions, validaciones, negocio |
| **mapActionError** | Traducir errores del servidor a mensajes amigables |

### Flujo Completo

```
Server Action falla
    ↓
throw mapActionError(error)  ← Traduce a español
    ↓
catch (error: any)           ← Captura en useTransition
    ↓
toast.error(error.message)   ← Muestra al usuario
```

**Si algo falla en el renderizado:**
```
Component.render() falla
    ↓
Error Boundary lo atrapa
    ↓
Muestra error.tsx
```

---

## 🚀 Próximos Pasos

1. ✅ Mantén tu patrón actual (está perfecto)
2. ✅ El Error Boundary que creamos es la red de seguridad
3. ⏸️ (Opcional) Considera el hook personalizado si ves mucha repetición
4. ⏸️ (Futuro) Integra logging/monitoreo en el catch

**No necesitas hacer nada más.** Tu arquitectura ya maneja correctamente ambos tipos de errores.
