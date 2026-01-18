# 📝 Backlog & Roadmap Técnico

## 🏗️ Arquitectura & Errores (Result Pattern)

> **Contexto:** Definido en `PROPUESTA_NEG_VS_TEC.md`. Separación estricta entre errores de negocio (Resultados) y técnicos (Excepciones).

### 📋 Tareas Pendientes
- [ ] **Definir Tipo Base:** Crear `src/core/types/action-result.ts`.
  ```typescript
  export type ActionResult<T> = 
    | { success: true; data: T } 
    | { success: false; error: string; count?: number };
  ```
- [ ] **Refactor de Server Actions:** Migrar acciones de `Users` y `Clients` al patrón `return { success: false }`.
  - *Regla:* Eliminar `try/catch` globales en Server Actions si solo es para envolver errores de negocio.
  - *Regla:* Mantener `throw` solo para fallos técnicos de Prisma/Red.
- [ ] **Estandarización de Cliente:**
  - Usar `if (!result.success)` para manejo lineal en UI.
  - Reservar `toast.promise` solo para procesos largos (Auth/Importaciones).
- (NUNCA SE IMPLEMENTÓ) **Limpieza:** Deprecar wrappers complejos (vieja `safeAction` si existe) en favor de `try/catch` explícito y local.

---

## 🎨 UX & Feedback (Toasts)

### 📋 Resumen de Decisiones

| Escenario | Patrón Recomendado | Estado |
|:---|:---|:---:|
| **Autenticación** | `authToasts` | ✅ Implementado |
| **CRUD estándar** | `toast.success/error` directo | ✅ Mantener |
| **Procesos largos** | `toast.promise` (si surge la necesidad) | ⏸️ Futuro |
| **`appToasts` global** | NO implementar | ❌ No necesario |

---

## 🧐 ¿Debo mantener `authToasts`?

### 🔍 Análisis Técnico
La implementación actual de `authToasts` es un **proxy manual** de Sonner que presenta deficiencias:
1. **Manejo de IDs:** Forzar el uso manual de `dismiss()` e IDs para cerrar estados de `loading` es propenso a errores (habitualmente se olvida cerrar el toast o se crean toasts duplicados).
2. **Indirección innecesaria:** No aporta lógica extra (estilos, iconos personalizados o lógica de negocio) que justifique una capa adicional sobre la librería.

### 🏆 Veredicto: NO es necesario
**`toast.promise` es la solución definitiva.** Es nativo, maneja automáticamente el ciclo de vida (cierre automático al resolver/fallar) y reduce la deuda técnica al eliminar archivos de utilidad innecesarios.

### 🚀 Recomendación
- **Deprecar `authToasts`:** No crear nuevas funcionalidades basadas en este objeto.
- **Migrar a `toast.promise`:** Utilizarlo directamente en los formularios de Auth.
  ```typescript
  toast.promise(authClient.signIn.email(...), {
    loading: 'Iniciando sesión...',
    success: 'Bienvenido',
    error: (err) => getErrorMessage(err.code)
  });
  ```
- **Resultado:** Código más limpio, menos archivos y una UI más robusta (sin loadings infinitos por olvidos de código).



## EJEMPLO: Implementación de `toast.promise` en `LoginForm`

Para migrar el login actual (que usa manejo manual de IDs y `authToasts`) a `toast.promise`, el cambio se vería así:

### 1. Preparación de los Imports
Primero, importaríamos `toast` directamente de `sonner` y nuestro mapper de errores.

```typescript
import { toast } from "sonner";
import { getErrorMessage } from "@/core/errors/error-mapping"; // Usar el mapper universal (Opcional si prefieres mapAuthError)
```

### 2. Implementación en `onSubmit`

Así quedaría la función refactorizada:

```typescript
async function onSubmit({ email, password, rememberMe }: SignInValues) {
  setError(null);
  setLoading(true); // Usar solo si se deshabilita el boton de envio de form

  const safeRedirect = redirect?.startsWith("/") ? redirect : "/dashboard";

  // 1. Definimos la promesa (Better Auth devuelve { data, error })
  const loginPromise = async () => {
    const { data, error } = await authClient.signIn.email({
      email,
      password,
      rememberMe,
    });
    
    // Si hay error, lo lanzamos para que toast.promise lo capture
    if (error) {
      const message = getErrorMessage(error.code); // O mapAuthError(error.code) DEPRECATED
      setError(message); // Actualizamos el estado local para el aviso visual en el form
      throw new Error(message);
    }
    
    return data;
  };

  // 2. Ejecutamos con toast.promise
  toast.promise(loginPromise(), {
    loading: 'Iniciando sesión...',
    success: () => {
      router.push(safeRedirect);
      return '¡Bienvenido de nuevo!';
    },
    error: (err: Error) => err.message,
    finally: () => setLoading(false) // Limpiamos el estado de carga del botón
  });
}
```

### 🧠 ¿Por qué es mejor este enfoque?

1.  **Adiós `authToasts.dismiss(toastId)`:** Ya no tienes que preocuparte por guardar el ID del toast ni de cerrarlo manualmente. Sonner lo hace por ti al terminar la promesa.
2.  **Sincronización Total:** El toast de éxito o error aparece exactamente cuando la promesa se resuelve o falla.
3.  **Código más Declarativo:** La lógica de "qué pasa si sale bien" y "qué pasa si sale mal" está encapsulada en las opciones de `toast.promise`.
4.  **Menos Deuda Técnica:** Eliminas la dependencia de un archivo extra (`auth-toasts.ts`) que solo servía de puente.

---


