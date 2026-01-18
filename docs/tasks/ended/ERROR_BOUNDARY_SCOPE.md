# 🎯 ¿Qué Atrapa EXACTAMENTE un Error Boundary?

**Fecha:** 2026-01-15  
**Objetivo:** Aclarar qué errores captura un Error Boundary y cuáles NO

---

## Conclusión final: Correcto

## ⚡ La Regla de Oro

**Error Boundaries solo atrapan errores en el "árbol de renderizado de React".**

### ✅ SÍ Atrapa

Errores que ocurren durante:
1. **Renderizado de componentes**
2. **Métodos del ciclo de vida** (useEffect, etc.)
3. **Constructores** (class components)

### ❌ NO Atrapa

Errores que ocurren en:
1. **Event handlers** (onClick, onSubmit, etc.)
2. **Código asíncrono** (setTimeout, promises sin await)
3. **Server-side rendering** (SSR)
4. **Errores en el propio Error Boundary**

---

## 🧪 Pruebas Prácticas

### Caso 1: Renderizado (✅ SÍ Atrapa)

```typescript
function MyComponent() {
  const data = null;
  
  // ✅ Error Boundary LO ATRAPA
  return <div>{data.name}</div>; // TypeError: Cannot read property 'name' of null
}
```

**Por qué:** El error ocurre durante el renderizado del componente.

---

### Caso 2: useEffect (✅ SÍ Atrapa)

```typescript
function MyComponent() {
  useEffect(() => {
    // ✅ Error Boundary LO ATRAPA
    throw new Error("Boom en useEffect");
  }, []);

  return <div>Hola</div>;
}
```

**Por qué:** `useEffect` es parte del ciclo de vida de React.

---

### Caso 3: Event Handler (❌ NO Atrapa)

```typescript
function MyComponent() {
  function handleClick() {
    // ❌ Error Boundary NO LO ATRAPA
    throw new Error("Boom en click");
  }

  return <button onClick={handleClick}>Click</button>;
}
```

**Por qué:** Los event handlers se ejecutan **fuera** del renderizado de React.

**Solución:**
```typescript
function handleClick() {
  try {
    throw new Error("Boom");
  } catch (error) {
    console.error(error);
    toast.error("Error al hacer click");
  }
}
```

---

### Caso 4: Async/Await en Event Handler (❌ NO Atrapa)

```typescript
function MyComponent() {
  async function handleClick() {
    // ❌ Error Boundary NO LO ATRAPA
    await fetch('/api/data'); // Si falla, NO lo atrapa
  }

  return <button onClick={handleClick}>Click</button>;
}
```

**Por qué:** Código asíncrono se ejecuta fuera del renderizado.

**Solución:**
```typescript
async function handleClick() {
  try {
    await fetch('/api/data');
  } catch (error) {
    toast.error("Error al cargar datos");
  }
}
```

---

### Caso 5: useTransition (❌ NO Atrapa)

```typescript
function MyComponent() {
  const [isPending, startTransition] = useTransition();

  function handleSubmit() {
    startTransition(async () => {
      // ❌ Error Boundary NO LO ATRAPA
      throw new Error("Boom en transition");
    });
  }

  return <button onClick={handleSubmit}>Submit</button>;
}
```

**Por qué:** `useTransition` captura errores internamente para no romper la UI.

**Solución:**
```typescript
startTransition(async () => {
  try {
    await serverAction();
  } catch (error: any) {
    toast.error(error.message);
  }
});
```

---

### Caso 6: Server Action (❌ NO Atrapa Directamente)

```typescript
// Server Action
export async function createUser(data: Input) {
  throw new Error("Usuario duplicado"); // ← Esto se lanza en el servidor
}

// Cliente
function MyComponent() {
  async function handleSubmit() {
    // ❌ Error Boundary NO LO ATRAPA (es async)
    await createUser(data);
  }

  return <button onClick={handleSubmit}>Crear</button>;
}
```

**Por qué:** El error se lanza en el servidor, no en el renderizado del cliente.

**Solución:**
```typescript
async function handleSubmit() {
  try {
    await createUser(data);
  } catch (error: any) {
    toast.error(error.message);
  }
}
```

---

## 🎯 Tu Caso Específico

### Server Actions con throw

```typescript
// src/modules/users/actions/create-user.ts
export async function createUser(data: Input) {
  try {
    await prisma.user.create({ data });
  } catch (error) {
    throw mapActionError(error); // ← Esto lanza en el servidor
  }
}
```

**¿El Error Boundary lo atrapa?**
❌ **NO**, porque:
1. El `throw` ocurre en el **servidor** (Server Action)
2. El error viaja al cliente como una promesa rechazada
3. Las promesas rechazadas NO activan Error Boundaries

**¿Cómo se maneja entonces?**
```typescript
// Cliente
function onSubmit(values: FormValues) {
  startTransition(async () => {
    try {
      await createUser(values); // ← Si falla, entra al catch
      toast.success("Creado");
    } catch (error: any) {
      toast.error(error.message); // ← Aquí manejas el error
    }
  });
}
```

---

## 📊 Tabla Resumen

| Escenario | Error Boundary | Solución |
|:---|:---:|:---|
| **Renderizado** (`<div>{null.name}</div>`) | ✅ | Ninguna, Error Boundary lo maneja |
| **useEffect** (`throw new Error()`) | ✅ | Ninguna, Error Boundary lo maneja |
| **onClick** (`throw new Error()`) | ❌ | `try/catch` manual |
| **async onClick** (`await fetch()`) | ❌ | `try/catch` manual |
| **useTransition** | ❌ | `try/catch` manual |
| **Server Action** | ❌ | `try/catch` en el cliente |
| **setTimeout** | ❌ | `try/catch` manual |
| **Promise.reject()** | ❌ | `.catch()` o `try/catch` |

---

## 🤔 Entonces, ¿Para Qué Sirve el Error Boundary?

### Caso de Uso Real: Bugs Inesperados

```typescript
function UserProfile({ user }: { user: User }) {
  // ✅ Si user es null por un bug, Error Boundary lo atrapa
  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
    </div>
  );
}
```

**Sin Error Boundary:**
- Pantalla blanca completa
- Usuario no sabe qué pasó
- Toda la app se rompe

**Con Error Boundary:**
- Muestra página de error amigable
- Usuario puede intentar de nuevo
- El resto de la app sigue funcionando

---

## 🎯 Regla Práctica

### ¿Debo usar Error Boundary o try/catch?

```
¿El error puede ocurrir durante el renderizado?
    ├─ SÍ → Error Boundary lo maneja
    └─ NO → ¿Es código asíncrono o event handler?
           └─ SÍ → Usa try/catch manual
```

### Ejemplos Prácticos

```typescript
// ✅ Error Boundary maneja esto
function Component() {
  const data = useData(); // Si falla al renderizar
  return <div>{data.value}</div>;
}

// ❌ Error Boundary NO maneja esto (necesitas try/catch)
function Component() {
  async function handleClick() {
    await serverAction(); // ← Necesitas try/catch aquí
  }
  return <button onClick={handleClick}>Click</button>;
}
```

---

## 🚀 Tu Arquitectura Actual (Correcta)

### Capa 1: Error Boundary
```typescript
// src/app/error.tsx
// Atrapa: Errores de renderizado, bugs en componentes
```

### Capa 2: try/catch en useTransition
```typescript
// src/modules/*/components/dialogs/*.tsx
startTransition(async () => {
  try {
    await serverAction(); // ← Atrapa errores de Server Actions
  } catch (error: any) {
    toast.error(error.message);
  }
});
```

**Ambas capas son necesarias porque manejan errores diferentes.**

---

## 🎓 Conclusión

### ¿Debería lanzar errores en cualquier sitio?

**NO.** Depende del contexto:

1. **En Server Actions:** ✅ Sí, lanza con `throw mapActionError(error)`
   - El cliente lo captura con `try/catch`

2. **En Renderizado:** ✅ Sí, el Error Boundary lo atrapa
   - Pero esto indica un bug, no un error de negocio

3. **En Event Handlers:** ❌ No, usa `try/catch` directamente
   - Error Boundary no los atrapa

4. **En useTransition:** ❌ No, usa `try/catch` dentro
   - `useTransition` los captura internamente

### Tu Patrón Actual es Perfecto

```typescript
// Server
export async function createUser(data: Input) {
  try {
    // ...
  } catch (error) {
    throw mapActionError(error); // ✅ Correcto
  }
}

// Cliente
startTransition(async () => {
  try {
    await createUser(data);
  } catch (error: any) {
    toast.error(error.message); // ✅ Correcto
  }
});
```

**No cambies nada.** El Error Boundary es solo la red de seguridad para bugs inesperados de renderizado.
