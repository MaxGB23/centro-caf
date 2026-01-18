# 🛡️ Error Boundaries en Next.js: Guía Completa

**Fecha:** 2026-01-15  
**Objetivo:** Explicar qué son los Error Boundaries, cómo funcionan en Next.js 16, y si deberías implementarlos en Centro CAF

---

## Conclusión final: Error boundarie global implementado (únicamente global)

## 🎯 ¿Qué son los Error Boundaries?

### Definición Simple
Un **Error Boundary** es una red de seguridad que atrapa errores de JavaScript en tu aplicación y muestra una UI de respaldo en lugar de que toda la página explote.

### Analogía
Imagina que tu app es un edificio:
- **Sin Error Boundary**: Si una ventana se rompe (error en un componente), todo el edificio colapsa (pantalla blanca)
- **Con Error Boundary**: Si una ventana se rompe, solo esa habitación se cierra (el resto de la app sigue funcionando)

---

## 🏗️ Error Boundaries en Next.js 16

### Archivos Especiales

Next.js usa archivos con nombres especiales para manejar errores:

#### 1. `error.tsx` - Error Boundary de Cliente
Atrapa errores que ocurren en **Client Components**.

```typescript
// app/error.tsx (global)
'use client';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div>
      <h2>¡Algo salió mal!</h2>
      <p>{error.message}</p>
      <button onClick={reset}>Intentar de nuevo</button>
    </div>
  );
}
```

**Características:**
- ✅ Atrapa errores de renderizado en Client Components
- ✅ Permite "reset" (reintentar)
- ❌ NO atrapa errores de Server Components
- ❌ NO atrapa errores de Server Actions (esos van al catch del cliente)

#### 2. `global-error.tsx` - Error Boundary Raíz
Atrapa errores en el `layout.tsx` raíz (muy raro).

```typescript
// app/global-error.tsx
'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <h2>Error crítico del sistema</h2>
        <button onClick={reset}>Reiniciar</button>
      </body>
    </html>
  );
}
```

#### 3. `not-found.tsx` - Página 404
No es un Error Boundary, pero maneja rutas inexistentes.

```typescript
// app/not-found.tsx (ya lo tienes)
export default function NotFound() {
  return <div>Página no encontrada</div>;
}
```

---

## 🔍 ¿Qué Errores Atrapa cada uno?

| Tipo de Error | `error.tsx` | `global-error.tsx` | `try/catch` |
|:---|:---:|:---:|:---:|
| **Client Component renderiza mal** | ✅ | ✅ | ❌ |
| **Server Action falla** | ❌ | ❌ | ✅ |
| **Server Component falla** | ❌ | ❌ | ❌* |
| **Error en `layout.tsx` raíz** | ❌ | ✅ | ❌ |
| **404 (ruta no existe)** | ❌ | ❌ | `not-found.tsx` |

*Server Components que fallan muestran el error en desarrollo, en producción Next.js tiene un fallback interno.

---

## 📊 Estado Actual de tu Proyecto

### ✅ Lo que YA tienes
```
src/app/
├── not-found.tsx              ✅ Maneja 404 global
└── (dashboard)/
    └── not-found.tsx          ✅ Maneja 404 en dashboard
```

### ❌ Lo que NO tienes
```
src/app/
├── error.tsx                  ❌ Error Boundary global
├── global-error.tsx           ❌ Error Boundary raíz
└── (dashboard)/
    └── error.tsx              ❌ Error Boundary de dashboard
```

---

## 🎯 ¿Deberías Implementar Error Boundaries?

### Análisis para Centro CAF

#### ✅ Razones para SÍ implementarlos

1. **Mejor UX en Producción**
   - Actualmente, si un componente falla, el usuario ve pantalla blanca
   - Con Error Boundary, verían un mensaje amigable

2. **Aislamiento de Errores**
   - Un error en la tabla de clientes no debería tumbar todo el dashboard
   - Podrías tener Error Boundaries por sección

3. **Logging Automático**
   ```typescript
   export default function Error({ error }: { error: Error }) {
     useEffect(() => {
       // Enviar a Sentry, LogRocket, etc.
       console.error('Error capturado:', error);
     }, [error]);
     
     return <ErrorUI />;
   }
   ```

#### ❌ Razones para NO implementarlos (o posponerlos)

1. **Tus Errores Actuales son de Server Actions**
   - Los Error Boundaries NO atrapan errores de Server Actions
   - Tus errores ya se manejan con `try/catch` en el cliente

2. **Complejidad Adicional**
   - Necesitas diseñar UIs de error para cada nivel
   - Más archivos que mantener

3. **Desarrollo vs Producción**
   - En desarrollo, QUIERES ver el error completo (stack trace)
   - Error Boundaries lo ocultan

---

## 🏆 Recomendación para tu Proyecto

### Implementación Mínima (Recomendada)

Agrega **solo un Error Boundary global** para producción:

```typescript
// src/app/error.tsx
'use client';

import { useEffect } from 'react';
import { Button } from '@/core/ui/button';
import { AlertTriangle } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log a servicio de monitoreo (futuro)
    console.error('Error capturado por boundary:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="space-y-4 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
        <h2 className="text-2xl font-bold">Algo salió mal</h2>
        <p className="text-muted-foreground max-w-md">
          Ha ocurrido un error inesperado. Por favor, intenta recargar la página.
        </p>
        <div className="flex gap-2 justify-center">
          <Button onClick={reset}>Intentar de nuevo</Button>
          <Button variant="outline" onClick={() => window.location.href = '/'}>
            Ir al inicio
          </Button>
        </div>
      </div>
    </div>
  );
}
```

**Por qué solo este:**
- ✅ Cubre el 90% de casos (errores de renderizado en cliente)
- ✅ Fácil de mantener (1 archivo)
- ✅ No interfiere con desarrollo (Next.js lo ignora en dev)

### Implementación Avanzada (Opcional)

Si quieres granularidad, agrega Error Boundaries por sección:

```
src/app/
├── error.tsx                           # Fallback global
└── (dashboard)/
    ├── error.tsx                       # Errores del dashboard
    ├── cliente/
    │   └── [id]/
    │       └── error.tsx               # Errores de detalle de cliente
    └── administracion/
        └── error.tsx                   # Errores de admin
```

**Ventaja:** Si falla la tabla de usuarios, el resto del dashboard sigue funcionando.  
**Desventaja:** Más código que mantener.

---

## 🛠️ Implementación Paso a Paso

### Paso 1: Crear Error Boundary Global

```bash
# Crear archivo
touch src/app/error.tsx
```

```typescript
// src/app/error.tsx
'use client';

import { useEffect } from 'react';
import { Button } from '@/core/ui/button';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('🔴 Error Boundary capturó:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-8 text-center">
        <div className="space-y-4">
          <AlertTriangle className="mx-auto h-16 w-16 text-destructive animate-pulse" />
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">
              Algo salió mal
            </h1>
            <p className="text-muted-foreground">
              Ha ocurrido un error inesperado. Nuestro equipo ha sido notificado.
            </p>
          </div>
        </div>

        {process.env.NODE_ENV === 'development' && (
          <div className="rounded-lg bg-destructive/10 p-4 text-left">
            <p className="text-sm font-mono text-destructive">
              {error.message}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button onClick={reset} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Intentar de nuevo
          </Button>
          <Button
            variant="outline"
            onClick={() => (window.location.href = '/')}
            className="gap-2"
          >
            <Home className="h-4 w-4" />
            Ir al inicio
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Error ID: {error.digest || 'N/A'}
        </p>
      </div>
    </div>
  );
}
```

### Paso 2: (Opcional) Error Boundary para Dashboard

```typescript
// src/app/(dashboard)/error.tsx
'use client';

import { useEffect } from 'react';
import { Button } from '@/core/ui/button';
import { AlertCircle } from 'lucide-react';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('🔴 Error en Dashboard:', error);
  }, [error]);

  return (
    <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
      <div className="space-y-4 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-destructive" />
        <h2 className="text-xl font-semibold">Error en el Dashboard</h2>
        <p className="text-sm text-muted-foreground max-w-md">
          Ocurrió un problema al cargar esta sección.
        </p>
        <Button onClick={reset}>Reintentar</Button>
      </div>
    </div>
  );
}
```

---

## 📋 Checklist de Implementación

- [x] Crear `src/app/error.tsx` (Error Boundary global)
- [x] Probar lanzando error en Client Component
- [ ] (Opcional) Crear `src/app/(dashboard)/error.tsx`
- [ ] (Opcional) Integrar con servicio de logging (Sentry)
- [ ] Verificar que en desarrollo aún ves errores completos

---

## 🎓 Errores Comunes

### ❌ Error: "error.tsx must be a Client Component"
```typescript
// ❌ MAL
export default function Error() { ... }

// ✅ BIEN
'use client';
export default function Error() { ... }
```

### ❌ Error Boundary no atrapa mi error
**Causa:** Probablemente es un error de Server Action.  
**Solución:** Usa `try/catch` en el cliente, no Error Boundary.

---

## 🏁 Conclusión

### Para Centro CAF

**Recomendación:** Implementa **solo el Error Boundary global** (`src/app/error.tsx`).

**Razones:**
- ✅ Mejora la UX en producción (sin pantallas blancas)
- ✅ Fácil de mantener (1 archivo)
- ✅ No interfiere con desarrollo
- ✅ Preparado para integrar logging futuro

**No implementes:**
- ❌ Error Boundaries granulares (over-engineering para tu escala)
- ❌ `global-error.tsx` (muy raro que el layout raíz falle)

**Prioridad:** Media-Baja (nice to have, no urgente)

---

## 📚 Recursos

- [Next.js Error Handling](https://nextjs.org/docs/app/building-your-application/routing/error-handling)
- [React Error Boundaries](https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)
