# 🎯 Result Pattern vs Throw: Análisis para Next.js 16 (2026)

**Fecha:** 2026-01-15  
**Contexto:** Evaluación del patrón Result/Either como alternativa a `throw` en Server Actions

---

## 📋 La Propuesta: Patrón Result

### Concepto
En lugar de lanzar errores, retornar un objeto que puede ser éxito o error:

```typescript
type Result<T> = 
  | { success: true; data: T }
  | { success: false; error: string };

// Uso
export async function createUser(data: Input): Promise<Result<User>> {
  if (emailExists) {
    return { success: false, error: "Email ya existe" }; // ← No throw
  }
  return { success: true, data: newUser };
}
```

### Beneficios Prometidos
- ✅ Cero códigos 500
- ✅ Consola limpia (sin stack traces)
- ✅ Sin source map warnings
- ✅ Mejor DX (Developer Experience)

---

## ⚖️ Mi Análisis Profesional

### 🟢 Casos donde Result ES MEJOR que Throw

#### 1. **Validaciones de Negocio Esperadas**
```typescript
// ✅ BIEN: Validación esperada
async function purchaseProduct(id: string): Promise<Result<Order>> {
  const stock = await getStock(id);
  if (stock === 0) {
    return { success: false, error: "Producto agotado" }; // ← Esperado
  }
  // ...
}
```
**Por qué:** "Producto agotado" no es un error del sistema, es un estado válido del negocio.

#### 2. **Flujos con Múltiples Puntos de Fallo**
```typescript
async function processPayment(): Promise<Result<Payment>> {
  const validation = validateCard();
  if (!validation.valid) return { success: false, error: validation.reason };
  
  const charge = await chargeCard();
  if (!charge.success) return { success: false, error: charge.error };
  
  return { success: true, data: payment };
}
```
**Por qué:** Evita try/catch anidados, el código es más lineal.

#### 3. **APIs Públicas o Librerías**
Si estás creando una librería que otros usarán, Result es más predecible que throw.

---

### 🔴 Casos donde Throw ES MEJOR que Result

#### 1. **Errores Inesperados (Bugs Reales)**
```typescript
// ❌ MAL: Ocultar un bug
async function getUser(id: string): Promise<Result<User>> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) return { success: false, error: "Usuario no encontrado" };
  return { success: true, data: user };
}

// ✅ BIEN: Exponer el bug
async function getUser(id: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new Error("USER_NOT_FOUND"); // ← Esto NO debería pasar
  return user;
}
```
**Por qué:** Si un usuario "no existe" cuando debería, es un bug. Quieres el stack trace.

#### 2. **Integración con el Ecosistema de Next.js**
Next.js 16 tiene características que **dependen de throw**:
- **Error Boundaries**: Solo capturan errores lanzados
- **`error.tsx`**: Solo se activa con throw
- **Logging automático**: Vercel/Railway capturan throws, no Results

```typescript
// Con throw: error.tsx se activa automáticamente
export default function ErrorPage({ error }: { error: Error }) {
  return <div>Algo salió mal: {error.message}</div>;
}

// Con Result: Tienes que manejar manualmente en CADA página
```

#### 3. **Prisma y Otras Librerías**
Prisma lanza errores. Si usas Result, terminas haciendo esto:

```typescript
// ❌ Conversión innecesaria
try {
  const user = await prisma.user.create({ data });
  return { success: true, data: user };
} catch (error) {
  return { success: false, error: mapError(error) };
}
```
Estás "envolviendo" throws de todas formas.

---

## 🎯 Mi Recomendación para tu Proyecto

### Patrón Híbrido (Best of Both Worlds)

```typescript
// 1. Errores de Validación de Negocio → Result
export async function createUser(data: Input): Promise<Result<User>> {
  // Validación Zod
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: "VALIDATION_ERROR" };
  }

  try {
    const user = await prisma.user.create({ data: parsed.data });
    return { success: true, data: user };
  } catch (error) {
    // 2. Errores Inesperados (DB, Red) → Throw
    throw mapActionError(error); // ← Sigue lanzando para bugs
  }
}
```

### Regla de Decisión

| Situación | Patrón | Razón |
|:---|:---|:---|
| **Email duplicado** | Result | Esperado, parte del flujo |
| **Conexión DB perdida** | Throw | Inesperado, quieres el stack |
| **Límite de sesiones alcanzado** | Result | Validación de negocio |
| **Prisma P2025 (registro no existe)** | Throw | Probablemente un bug |
| **Usuario no autenticado** | Throw | Middleware debió bloquearlo |

---

## 📊 Comparativa Práctica

### Escenario: Crear Usuario con Email Duplicado

#### Opción A: Throw (Actual)
```typescript
// Server
export async function createUser(data: Input) {
  try {
    await prisma.user.create({ data });
  } catch (error) {
    throw mapActionError(error); // "Email ya existe"
  }
}

// Cliente
try {
  await createUser(data);
  toast.success("Creado");
} catch (error: any) {
  toast.error(error.message); // "Email ya existe"
}
```

**Consola:**
```
⨯ Error: Email ya existe
  at mapActionError (...)
  at createUser (...)
POST /api/users 500 in 45ms
```

#### Opción B: Result
```typescript
// Server
export async function createUser(data: Input): Promise<Result<User>> {
  try {
    const user = await prisma.user.create({ data });
    return { success: true, data: user };
  } catch (error) {
    return { success: false, error: mapActionError(error).message };
  }
}

// Cliente
const result = await createUser(data);
if (!result.success) {
  toast.error(result.error); // "Email ya existe"
  return;
}
toast.success("Creado");
```

**Consola:**
```
POST /api/users 200 in 45ms
```

---

## 🏆 Veredicto Final

### Para tu Proyecto Actual (Centro CAF)

**Mantén Throw + Mejoras Menores**

**Por qué:**
1. **Ya está implementado** y funciona bien
2. **Los 500 no son malos** - indican que algo requiere atención
3. **Source map warnings** son ruido de Next.js, no de tu código
4. **Migrar a Result** requiere refactorizar 30+ archivos sin beneficio real

### Mejoras Sugeridas (Sin Cambiar Patrón)

1. **Silenciar Source Map Warnings**
   ```typescript
   // next.config.ts
   webpack: (config) => {
     config.ignoreWarnings = [/Failed to parse source map/];
     return config;
   }
   ```

2. **Agregar Contexto a Errores**
   ```typescript
   } catch (error) {
     console.error('🔴 [createUser]', { email: data.email, error });
     throw mapActionError(error);
   }
   ```

3. **Usar Error Boundaries**
   Ya tienes `error.tsx`, aprovéchalo para errores inesperados.

---

## 🔮 Cuándo Considerar Result Pattern

Cambia a Result si:
- ✅ Tienes >10 validaciones de negocio por acción
- ✅ Necesitas retornar múltiples errores simultáneos
- ✅ Estás construyendo una API pública/SDK
- ✅ El equipo prefiere programación funcional estricta

**No cambies si:**
- ❌ Solo quieres "limpiar la consola" (cosmético)
- ❌ Tienes <5 módulos (over-engineering)
- ❌ El equipo no está familiarizado con Result (curva de aprendizaje)

---

## 📚 Recursos de Referencia

### Proyectos que usan Result
- [tRPC](https://trpc.io/) - Usa Result internamente
- [Effect-TS](https://effect.website/) - Biblioteca funcional completa

### Proyectos que usan Throw
- [Next.js oficial](https://nextjs.org/docs) - Todos los ejemplos usan throw
- [T3 Stack](https://create.t3.gg/) - Usa throw + error boundaries

---

## 🎓 Conclusión

**El patrón Result NO es inherentemente mejor que Throw en Next.js 16.**

Es una herramienta para casos específicos. Para tu proyecto:
- Los errores actuales son **informativos, no ruido**
- El stack trace es **útil para debugging**
- Los 500 son **apropiados para errores de servidor**

**Recomendación:** Mantén tu arquitectura actual. Es sólida, idiomática de Next.js, y no tiene problemas reales que resolver.
