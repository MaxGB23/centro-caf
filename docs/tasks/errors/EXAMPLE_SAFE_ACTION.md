# 🧪 Ejemplo: Implementación del Patrón SafeAction (Result Pattern)

Este documento muestra el código final y limpio de cómo aplicar la arquitectura de resultados en lugar de excepciones.

## 1. El Tipo de Resultado (`ActionResult`)
Primero definimos qué estructura tendrá la respuesta de nuestras acciones.

```typescript
// src/core/types/action-result.ts
import { APP_ERROR_CODES } from '@/core/errors/error-codes';

export type ActionError = keyof typeof APP_ERROR_CODES;

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ActionError };
```

---

## 2. El Helper `safeAction` (La Adaptación)
Esta es la utilidad que "atrapa" los errores técnicos y los convierte en resultados seguros.

```typescript
// src/core/utils/safe-action.ts
import { ActionResult } from "@/core/types/action-result";
import { isPrismaUnique } from "@/core/prisma/utils"; // Suposición de helper

export async function safeAction<T>(
  promise: Promise<T>
): Promise<ActionResult<T>> {
  try {
    const data = await promise;
    return { ok: true, data };
  } catch (error: any) {
    console.error("🚨 Critical Action Error:", error);

    // Detección automática de errores comunes de Prisma
    if (error.code === 'P2002') {
      return { ok: false, error: 'VALIDATION_ERROR' }; 
    }

    // Fallback para errores desconocidos
    return { ok: false, error: "UNKNOWN_ERROR" };
  }
}
```

---

## 3. Implementación en la Server Action
La acción se vuelve mucho más legible al no tener que manejar `try/catch` internos.

```typescript
// src/modules/users/actions/create-user.ts (SERVER ACTION)
import { safeAction } from "@/core/utils/safe-action";
import { ActionResult } from "@/core/types/action-result";

export async function createUser(data: Input): Promise<ActionResult<User>> {
  // 1. Regla de negocio explícita (Antes de realizar la acción)
  const existing = await prisma.user.findUnique({ where: { email: data.email }});
  
  if (existing) {
    return { ok: false, error: 'USER_ALREADY_EXISTS' };
  }

  // 2. Ejecutar operación técnica "protegida"
  return safeAction(
    prisma.user.create({ data })
  );
}
```

---

## 4. Uso en el Componente Cliente
El componente ya no necesita estar envuelto en un `try/catch` global, simplemente fluye según el resultado.

```tsx
// src/modules/users/components/create-user-dialog.tsx (CLIENT COMPONENT)
"use client"
import { getErrorMessage } from "@/core/errors/error-mapping";

export function CreateUserDialog() {
  const [isPending, startTransition] = useTransition();

  const onSubmit = async (values: any) => {
    startTransition(async () => {
      // 1. Llamada a la acción (Retorna un objeto, no lanza error)
      const result = await createUser(values);

      // 2. Verificamos el estado de la operación de forma explícita
      if (!result.ok) {
        // Traducimos el código (ej: 'USER_ALREADY_EXISTS') a mensaje amigable
        const message = getErrorMessage(result.error);
        toast.error(message);
        return;
      }

      // 3. Si llegamos aquí, result.ok es true y result.data tiene el usuario
      toast.success(`Usuario ${result.data.name} creado con éxito`);
      closeDialog();
    });
  };

  return (
    // ... JSX del formulario ...
    <Button loading={isPending} onClick={form.handleSubmit(onSubmit)}>
      Guardar
    </Button>
  );
}
```

---

## 📊 Resumen del Flujo de Datos

1.  **Componente:** Llama a `createUser`.
2.  **Server Action:** Verifica duplicados (error de negocio). Si todo bien, llama a `safeAction`.
3.  **SafeAction:** Ejecuta `prisma.create`. Si la DB falla, atrapa el error y devuelve `{ ok: false }`.
4.  **Componente:** Recibe el objeto, checa `if (!result.ok)` y muestra el mensaje correspondiente usando tu sistema de mapeo actual.

**Resultado:** Un código predecible, fácil de debugear y sin "explosiones" (throws) inesperadas.

---

## 🔐 5. Integración con Better Auth

Better Auth ya implementa el patrón de resultados por defecto (devuelve `{ data, error }`). Así se integra con nuestra arquitectura.

### A. En el Cliente (Login / Registro)
Ya no necesitas `safeAction` ni `try/catch`, ya que la librería no lanza excepciones para errores de negocio.

```tsx
// src/app/(auth)/login/login-form.tsx
const onSubmit = async (values: SignInValues) => {
  // Better Auth devuelve el objeto directamente
  const { data, error } = await authClient.signIn.email({
    email: values.email,
    password: values.password,
  });

  if (error) {
    // Traducimos el código de error de Better Auth (ej: 'INVALID_PASSWORD')
    const message = getErrorMessage(error.code);
    setError(message);
    toast.error(message);
    return;
  }

  // Éxito: data contiene la sesión
  router.push("/dashboard");
};
```

### B. En el Servidor (Services / Actions)
Cuando usas Better Auth en el servidor (a través de `auth.api`), puedes normalizar sus respuestas a nuestro tipo `ActionResult`.

```typescript
// src/modules/users/services/user-management.service.ts
export async function createUserAsAdmin(data: CreateUserInput): Promise<ActionResult<User>> {
  try {
    const res = await auth.api.signUpEmail({
      body: { email: data.email, password: data.password, name: data.name },
      asResponse: false
    });

    if (!res?.user) {
      return { ok: false, error: 'FAILED_TO_CREATE_USER' };
    }

    // Operación adicional en Prisma protegida por safeAction
    return await safeAction(
      prisma.user.update({
        where: { id: res.user.id },
        data: { role: data.role, position: data.position }
      })
    );

  } catch (error: any) {
    // Si Better Auth lanza un error de negocio como excepción en servidor
    if (error.code === 'USER_ALREADY_EXISTS') {
      return { ok: false, error: 'USER_ALREADY_EXISTS' };
    }
    
    // Errores técnicos (DB caída) se lanzan para el Error Boundary
    throw error;
  }
}
```

---

## 🎯 Conclusión de la Arquitectura Híbrida

1.  **Librerías Modernas (Better Auth):** Usamos su patrón `{ data, error }` nativo.
2.  **Operaciones Técnicas (Prisma):** Las envolvemos en `safeAction` para convertirlas en resultados.
3.  **UI:** Consume siempre el mismo patrón: `if (!result.ok) { handle error }`.

