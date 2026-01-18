# 🔍 Análisis Crítico: Arquitectura de Manejo de Errores

**Fecha:** 2026-01-15  
**Objetivo:** Evaluar si la implementación actual de manejo de errores es apropiada para la escala del proyecto o si constituye over-engineering.

---

## 📊 Estado Actual de la Implementación

### Componentes del Sistema de Errores

1. **`error-codes.ts`**: Define constantes (`APP_ERROR_CODES`, `PRISMA_ERROR_CODES`)
2. **`app-errors.ts`**: Mapeo de códigos a mensajes en español (dominio de negocio)
3. **`auth-errors.ts`**: Mapeo de códigos a mensajes en español (dominio de autenticación) + función `mapAuthError`
4. **`error-mapping.ts`**: 
   - `getErrorMessage(codeOrMessage)`: Traduce códigos de ambos dominios
   - `mapActionError(error)`: Normaliza errores de servidor (Prisma, Better-Auth, custom)

### Flujo de Errores Actual

```
Server Action (error ocurre)
    ↓
mapActionError(error)
    ├─ Detecta Prisma (P2002, P2025, P2003)
    ├─ Detecta Better-Auth (error.body.code)
    └─ Traduce con getErrorMessage()
    ↓
throw new Error(mensaje_español)
    ↓
Cliente recibe error.message
    ↓
toast.error(error.message) ✅
```

---

## ⚖️ Análisis de Complejidad

### 🟢 Aspectos Positivos (Justificados)

1. **Centralización de Mensajes**
   - ✅ **Justificado**: Facilita i18n futuro sin tocar 50 componentes
   - ✅ **Justificado**: Consistencia en mensajes (evita "Usuario existe" vs "El usuario ya existe")

2. **Separación de Dominios (Auth vs App)**
   - ✅ **Justificado**: Auth no debe conocer errores de negocio (SOLID - Single Responsibility)
   - ✅ **Justificado**: Permite evolucionar cada dominio independientemente

3. **Detección Automática de Prisma**
   - ✅ **Justificado**: Evita repetir `if (error.code === 'P2002')` en cada action
   - ✅ **Justificado**: Safety net para errores de DB no anticipados

4. **Detección de Better-Auth**
   - ✅ **Justificado**: La librería tiene estructura especial (`error.body.code`)
   - ✅ **Justificado**: Sin esto, todos los errores de auth saldrían en inglés

### 🟡 Aspectos Cuestionables (Posible Over-Engineering)

1. **Dos Funciones de Mapeo (`mapAuthError` vs `getErrorMessage`)**
   - 🤔 **Cuestionable**: ¿Por qué mantener `mapAuthError` si `getErrorMessage` hace lo mismo + más?
   - **Impacto**: Confusión para desarrolladores nuevos ("¿Cuál uso?")
   - **Solución Propuesta**: Deprecar `mapAuthError`, usar solo `getErrorMessage`

2. **`getErrorMessage` en el Cliente**
   - 🤔 **Cuestionable**: Si el servidor ya traduce con `mapActionError`, ¿por qué necesitamos traducir en el cliente?
   - **Caso Real**: Solo útil si llamamos directamente a `authClient` (login form)
   - **Solución Propuesta**: Documentar claramente que `getErrorMessage` es SOLO para `authClient`, no para Server Actions

3. **Tres Capas de Abstracción**
   - 🤔 **Cuestionable**: `error-codes.ts` → `app-errors.ts` → `getErrorMessage()`
   - **Impacto**: Para cambiar un mensaje, hay que abrir 2 archivos
   - **Contrapunto**: Esto es estándar en proyectos enterprise (separar código de texto)

---

## 🎯 Propuestas de Simplificación

### Opción A: Mantener Todo (Status Quo)
**Descripción**: No cambiar nada, solo mejorar documentación.

#### ✅ Pros
- Ya está implementado y funcionando
- Preparado para escalar (i18n, múltiples idiomas)
- Cumple con principios SOLID

#### ❌ Contras
- Curva de aprendizaje para nuevos devs
- Dos funciones que hacen casi lo mismo (`mapAuthError` vs `getErrorMessage`)

#### 📝 Acción Requerida
- Documentar en `MEGA_ARCHITECTURE_PROPOSAL.md` cuándo usar cada función
- Agregar comentarios JSDoc en `error-mapping.ts`

---

### Opción B: Simplificar Utilidades del Cliente
**Descripción**: Eliminar `mapAuthError`, usar solo `getErrorMessage` en todos lados.

#### ✅ Pros
- Una sola función para recordar
- Menos código que mantener
- Más flexible (funciona con cualquier error)

#### ❌ Contras
- Requiere refactorizar `login-form.tsx` y otros componentes de auth
- Rompe el "contrato" de que `mapAuthError` es específico de auth

#### 📝 Acción Requerida
```typescript
// Antes (login-form.tsx)
const message = mapAuthError(error.code);

// Después
const message = getErrorMessage(error.code);
```

---

### Opción C: Simplificación Radical (Minimalist)
**Descripción**: Eliminar `error-codes.ts`, poner todo en `app-errors.ts` y `auth-errors.ts`.

#### ✅ Pros
- Menos archivos (2 en lugar de 4)
- Más directo: código y mensaje en el mismo lugar

#### ❌ Contras
- ⚠️ **ALTO RIESGO**: Mezcla constantes con strings
- Dificulta importar solo códigos (sin mensajes)
- No es escalable para i18n

#### 📝 Veredicto
❌ **NO RECOMENDADO** - Esto SÍ sería un paso atrás

---

## 🏆 Recomendación Final

### Veredicto: **Opción A Modificada (Mantener + Pequeños Ajustes)**

La arquitectura actual **NO es over-engineering**. Es apropiada para un proyecto que:
- Maneja múltiples dominios (Auth, Clientes, Pagos, Sesiones)
- Usa librerías externas con estructuras de error propias (Better-Auth, Prisma)
- Podría crecer a requerir i18n

### Ajustes Sugeridos (Sin Refactor Mayor)

1. **Deprecar `mapAuthError` suavemente**
   ```typescript
   /**
    * @deprecated Usa `getErrorMessage` en su lugar para mayor cobertura
    */
   export function mapAuthError(code?: string): string {
     return getErrorMessage(code || '');
   }
   ```

2. **Agregar JSDoc a `getErrorMessage`**
   ```typescript
   /**
    * Traduce un código de error (AUTH o APP) a mensaje en español.
    * 
    * @example
    * // En componentes que llaman authClient directamente
    * const msg = getErrorMessage(error.code);
    * 
    * // En componentes que llaman Server Actions
    * toast.error(error.message); // Ya viene traducido
    */
   export function getErrorMessage(codeOrMessage: string): string { ... }
   ```

3. **Actualizar Guía en `MEGA_ARCHITECTURE_PROPOSAL.md`**
   - Simplificar tabla de decisión
   - Enfatizar: "Si usas Server Action, usa `error.message` directo"

---

## 📈 Escala del Proyecto vs Complejidad

| Tamaño del Proyecto | Arquitectura Recomendada |
|:---|:---|
| **1-2 módulos, sin auth** | ❌ Over-engineering. Usa `toast.error("mensaje")` directo |
| **3-5 módulos, con auth** | ✅ **Justificado** (caso actual) |
| **10+ módulos, multiidioma** | ✅✅ Necesario + agregar i18n library |

---

## 🎓 Lecciones Aprendidas

### Lo que SÍ es Over-Engineering
- Crear abstracciones "por si acaso" sin caso de uso real
- Más de 3 capas de indirección para una tarea simple
- Código que nadie entiende sin leer 5 archivos

### Lo que NO es Over-Engineering (Caso Actual)
- Separar códigos de mensajes (preparación para i18n)
- Centralizar lógica repetitiva (detección de Prisma/Better-Auth)
- Tener utilidades específicas por dominio (Auth vs App)

---

## 🚦 Señales de Alerta para el Futuro

Si en 6 meses ves esto, **SÍ** sería over-engineering:
- ❌ Agregar `mapPackageError`, `mapClientError`, etc. (usar `getErrorMessage`)
- ❌ Crear un "ErrorFactory" con 10 métodos
- ❌ Implementar un sistema de "error codes" con jerarquías y herencia

Mantén la simplicidad: **2 dominios (Auth + App), 1 mapper universal**.

---

## 🔄 Deprecación de `mapAuthError`

### Estado Actual
Tienes dos funciones que hacen prácticamente lo mismo:
- `mapAuthError(code)`: Solo busca en `AUTH_ERRORS_ES`
- `getErrorMessage(code)`: Busca en `AUTH_ERRORS_ES` + `APP_ERRORS_ES`

### Estrategia de Deprecación Suave

#### Paso 1: Marcar como Deprecated
```typescript
// src/core/auth/auth-errors.ts
/**
 * @deprecated Usa `getErrorMessage` de `@/core/errors/error-mapping` en su lugar.
 * Esta función se mantiene por compatibilidad pero será eliminada en versiones futuras.
 * 
 * Migración:
 * ```typescript
 * // Antes
 * import { mapAuthError } from '@/core/auth/auth-errors';
 * const msg = mapAuthError(error.code);
 * 
 * // Después
 * import { getErrorMessage } from '@/core/errors/error-mapping';
 * const msg = getErrorMessage(error.code);
 * ```
 */
export function mapAuthError(code?: string): string {
  return getErrorMessage(code || '');
}
```

#### Paso 2: Migrar Componentes Gradualmente
```typescript
// login-form.tsx (ANTES)
import { mapAuthError } from '@/core/auth/auth-errors';
const message = mapAuthError(error.code);

// login-form.tsx (DESPUÉS)
import { getErrorMessage } from '@/core/errors/error-mapping';
const message = getErrorMessage(error.code);
```

#### Paso 3: Eliminar (Futuro)
Después de migrar todos los usos, eliminar la función completamente.

---

## ⚡ Análisis de Performance: ¿Es Eficiente para Free Tier?

### Preocupación: "¿`mapActionError` recorre todos los errores?"

**Respuesta Corta:** No, es extremadamente eficiente. No afecta el free tier.

### Análisis Técnico

#### 1. Complejidad de `getErrorMessage`
```typescript
export function getErrorMessage(codeOrMessage: string): string {
  // O(1) - Hash table lookup
  if (codeOrMessage in APP_ERRORS_ES) {
    return APP_ERRORS_ES[codeOrMessage];
  }
  
  // O(1) - Hash table lookup
  if (codeOrMessage in AUTH_ERRORS_ES) {
    return AUTH_ERRORS_ES[codeOrMessage];
  }
  
  // O(1) - String return
  return codeOrMessage;
}
```

**Complejidad:** O(1) - Tiempo constante
**Memoria:** ~2KB (todos los mensajes en español)
**Ejecución:** <0.001ms

#### 2. Complejidad de `mapActionError`
```typescript
export function mapActionError(error: unknown): Error {
  // 1. Type check - O(1)
  if (error instanceof Error) {
    // 2. String comparison - O(1)
    if (prismaError.code === 'P2002') { ... }
    if (prismaError.code === 'P2025') { ... }
    if (prismaError.code === 'P2003') { ... }
    
    // 3. Property access - O(1)
    if (betterAuthError.body?.code) { ... }
    
    // 4. Call to getErrorMessage - O(1)
    return new Error(getErrorMessage(message));
  }
  
  // Total: O(1)
}
```

**Complejidad:** O(1) - Tiempo constante
**Ejecución:** <0.01ms
**Impacto en DB/PaaS:** CERO (se ejecuta en memoria)

### Comparativa con Alternativas

| Enfoque | Complejidad | Memoria | Impacto Free Tier |
|:---|:---:|:---:|:---:|
| **`mapActionError` (actual)** | O(1) | 2KB | ✅ Ninguno |
| **Switch gigante** | O(1) | 2KB | ✅ Ninguno |
| **Array.find()** | O(n) | 2KB | ✅ Ninguno |
| **DB lookup** | O(1) | 0KB | ❌ 1 query por error |

### Veredicto: ✅ Totalmente Eficiente

**Razones:**
1. **No hace queries a DB** - Todo en memoria
2. **Hash table lookups** - O(1), no recorre arrays
3. **Memoria insignificante** - 2KB vs 512MB de RAM del free tier
4. **Ejecución instantánea** - <0.01ms vs 100-500ms de una query

**Impacto en Free Tier:**
- ❌ NO consume requests de DB
- ❌ NO consume tiempo de CPU significativo
- ❌ NO consume memoria significativa
- ✅ Se ejecuta completamente en el servidor de Next.js

---

## 📁 Análisis de Complejidad de Archivos

### Estado Actual: 4 Archivos

```
src/core/errors/
├── error-codes.ts       (55 líneas)  - Constantes
├── app-errors.ts        (43 líneas)  - Mensajes de negocio
├── error-mapping.ts     (84 líneas)  - Lógica de mapeo
└── auth/
    └── auth-errors.ts   (41 líneas)  - Mensajes de auth
```

**Total:** 223 líneas en 4 archivos

### ¿Es Mucha Complejidad?

#### ✅ Argumentos a Favor (Mantener)

1. **Separación de Responsabilidades**
   - `error-codes.ts`: Solo constantes (importable sin mensajes)
   - `app-errors.ts`: Solo mensajes de negocio
   - `auth-errors.ts`: Solo mensajes de auth
   - `error-mapping.ts`: Solo lógica

---

### 📂 Desglose Detallado de Cada Archivo

#### 1. `error-codes.ts` - Constantes de Error

**Propósito:** Define códigos de error como constantes tipadas.

**Contenido:**
```typescript
// src/core/errors/error-codes.ts

// Códigos de Prisma (DB)
export const PRISMA_ERROR_CODES = {
  UNIQUE_CONSTRAINT_VIOLATION: 'P2002',
  RECORD_NOT_FOUND: 'P2025',
  FOREIGN_KEY_CONSTRAINT_FAILED: 'P2003',
} as const;

// Códigos de aplicación
export const APP_ERROR_CODES = {
  // Generic
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  
  // User
  USER_ALREADY_EXISTS: 'USER_ALREADY_EXISTS',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  CANNOT_DELETE_SELF: 'CANNOT_DELETE_SELF',
  FAILED_TO_CREATE_USER: 'FAILED_TO_CREATE_USER',
  
  // Package
  PACKAGE_NOT_FOUND: 'PACKAGE_NOT_FOUND',
  FAILED_TO_CREATE_PACKAGE: 'FAILED_TO_CREATE_PACKAGE',
  
  // Client
  CLIENT_NOT_FOUND: 'CLIENT_NOT_FOUND',
  
  // Payment
  PAYMENT_NOT_FOUND: 'PAYMENT_NOT_FOUND',
  
  // Session
  MAX_SESSIONS_REACHED: 'MAX_SESSIONS_REACHED',
} as const;

// Helper para verificar errores de Prisma
export function isPrismaUniqueConstraintError(error: any): boolean {
  return error?.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION;
}
```

**Cuándo Importar:**
```typescript
// ✅ En Server Actions para lanzar errores específicos
import { APP_ERROR_CODES } from '@/core/errors/error-codes';

if (!package) {
  throw new Error(APP_ERROR_CODES.PACKAGE_NOT_FOUND);
}
```

**Por Qué Separado:**
- ✅ Puedes importar solo códigos sin mensajes (tree-shaking)
- ✅ TypeScript autocompleta los códigos disponibles
- ✅ Cambiar un código actualiza todos los usos automáticamente

---

#### 2. `app-errors.ts` - Mensajes de Negocio

**Propósito:** Mapea códigos de error a mensajes en español para el dominio de negocio.

**Contenido:**
```typescript
// src/core/errors/app-errors.ts

export const APP_ERRORS_ES = {
  // Generic
  UNKNOWN_ERROR: "Ha ocurrido un error inesperado",
  VALIDATION_ERROR: "Un campo contiene información no permitida, por favor revisa con cuidado",
  
  // User
  USER_ALREADY_EXISTS: "El usuario ya existe",
  USER_NOT_FOUND: "El usuario no fue encontrado",
  CANNOT_DELETE_SELF: "No puedes eliminar tu propio usuario",
  FAILED_TO_CREATE_USER: "No se pudo crear el usuario",
  
  // Package
  PACKAGE_NOT_FOUND: "El paquete no fue encontrado",
  FAILED_TO_CREATE_PACKAGE: "No se pudo crear el paquete",
  
  // Client
  CLIENT_NOT_FOUND: "El cliente no fue encontrado",
  
  // Payment
  PAYMENT_NOT_FOUND: "El pago no fue encontrado",
  
  // Session
  MAX_SESSIONS_REACHED: "Se ha alcanzado el límite de sesiones para este paquete",
} as const;
```

**Cuándo Importar:**
```typescript
// ✅ En error-mapping.ts para traducir códigos
import { APP_ERRORS_ES } from './app-errors';

export function getErrorMessage(code: string): string {
  if (code in APP_ERRORS_ES) {
    return APP_ERRORS_ES[code as keyof typeof APP_ERRORS_ES];
  }
  return code;
}
```

**Por Qué Separado:**
- ✅ Facilita agregar i18n (`app-errors.en.ts`, `app-errors.fr.ts`)
- ✅ Los mensajes no se incluyen en el bundle si solo usas códigos
- ✅ Fácil editar mensajes sin tocar lógica

---

#### 3. `auth-errors.ts` - Mensajes de Autenticación

**Propósito:** Mapea códigos de error de Better-Auth a mensajes en español.

**Contenido:**
```typescript
// src/core/auth/auth-errors.ts

export const AUTH_ERRORS_ES = {
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Este usuario ya existe, utiliza otro correo",
  
  INVALID_EMAIL: "El correo no es válido",
  INVALID_PASSWORD: "La contraseña no es válida",
  INVALID_EMAIL_OR_PASSWORD: "Correo o contraseña incorrectos",
  
  EMAIL_NOT_VERIFIED: "El correo no ha sido verificado",
  SESSION_EXPIRED: "La sesión ha expirado",
  
  FAILED_TO_CREATE_SESSION: "No se pudo iniciar sesión, intenta de nuevo",
  FAILED_TO_GET_SESSION: "No se pudo obtener la sesión, intenta de nuevo",
  FAILED_TO_GET_USER_INFO: "No se pudo obtener la información del usuario, intenta de nuevo",
  FAILED_TO_UPDATE_PASSWORD: "No se pudo actualizar la contraseña",
  
  ACCOUNT_NOT_FOUND: "Cuenta no encontrada",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "Cuenta no encontrada",
  FAILED_TO_UNLINK_LAST_ACCOUNT: "No puedes desvincular la última cuenta",
  
  INVALID_TOKEN: "Token inválido",
  ID_TOKEN_NOT_SUPPORTED: "El token de identificación no es compatible",
  PROVIDER_NOT_FOUND: "Proveedor no disponible",
  
  PASSWORD_TOO_SHORT: "La contraseña es demasiado corta",
  PASSWORD_TOO_LONG: "La contraseña es demasiado larga",
  USER_ALREADY_HAS_PASSWORD: "El usuario ya tiene una contraseña asignada",
  EMAIL_CAN_NOT_BE_UPDATED: "El correo no puede ser actualizado",
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERRORS_ES;

/**
 * @deprecated Usa `getErrorMessage` de `@/core/errors/error-mapping` en su lugar.
 * Esta función se mantiene por compatibilidad pero será eliminada en versiones futuras.
 */
export function mapAuthError(code?: string): string {
  if (!code) return "Ha ocurrido un error inesperado";
  return AUTH_ERRORS_ES[code as AuthErrorCode] ?? "Por favor intenta de nuevo.";
}
```

**Cuándo Importar:**
```typescript
// ✅ En componentes de login/auth que usan authClient
import { getErrorMessage } from '@/core/errors/error-mapping';

const { error } = await authClient.signIn.email({ email, password });

if (error?.code) {
  const message = getErrorMessage(error.code);
  toast.error(message);
}
```

**Por Qué Separado:**
- ✅ Dominio de auth independiente del dominio de negocio
- ✅ Fácil mantener errores de Better-Auth actualizados
- ✅ No contamina `app-errors.ts` con errores de auth

---

#### 4. `error-mapping.ts` - Lógica de Traducción

**Propósito:** Centraliza la lógica de traducción de errores (Prisma, Better-Auth, custom).

**Contenido:**
```typescript
// src/core/errors/error-mapping.ts

import { APP_ERRORS_ES } from "./app-errors";
import { AUTH_ERRORS_ES } from "@/core/auth/auth-errors";
import { PRISMA_ERROR_CODES } from "./error-codes";

/**
 * Traduce un código de error (AUTH o APP) a mensaje en español.
 * 
 * @example
 * // En componentes que llaman authClient directamente
 * const msg = getErrorMessage(error.code);
 * 
 * // En componentes que llaman Server Actions
 * toast.error(error.message); // Ya viene traducido
 */
export function getErrorMessage(codeOrMessage: string): string {
  if (!codeOrMessage) return APP_ERRORS_ES.UNKNOWN_ERROR;

  // Check App Errors
  if (codeOrMessage in APP_ERRORS_ES) {
    return APP_ERRORS_ES[codeOrMessage as keyof typeof APP_ERRORS_ES];
  }

  // Check Auth Errors
  if (codeOrMessage in AUTH_ERRORS_ES) {
    return AUTH_ERRORS_ES[codeOrMessage as keyof typeof AUTH_ERRORS_ES];
  }

  // Fallback: Return the original string
  return codeOrMessage;
}

/**
 * Normaliza errores de Server Actions.
 * Detecta automáticamente errores de Prisma, Better-Auth, y códigos custom.
 * 
 * @example
 * // En Server Actions
 * try {
 *   await prisma.user.create({ data });
 * } catch (error) {
 *   throw mapActionError(error); // ← Traduce automáticamente
 * }
 */
interface PrismaErrorLike extends Error {
  code?: string;
  meta?: Record<string, unknown>;
}

export function mapActionError(error: unknown): Error {
  // 1. Handle Error Objects
  if (error instanceof Error) {
    const prismaError = error as PrismaErrorLike;
    const message = error.message;

    // Prisma Unique Constraint (P2002)
    if (prismaError.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
      return new Error("Ya existe un registro con estos datos.");
    }

    // Prisma Record Not Found (P2025)
    if (prismaError.code === PRISMA_ERROR_CODES.RECORD_NOT_FOUND) {
      return new Error("El registro solicitado no existe.");
    }

    // Foreign key constraint violation (P2003)
    if (prismaError.code === PRISMA_ERROR_CODES.FOREIGN_KEY_CONSTRAINT_FAILED) {
      return new Error("El registro no puede ser eliminado porque tiene registros relacionados.");
    }

    // Better-Auth errors (estructura error.body.code)
    const betterAuthError = error as any;
    if (betterAuthError.body?.code) {
      return new Error(getErrorMessage(betterAuthError.body.code));
    }

    // Translate standard codes
    return new Error(getErrorMessage(message));
  }

  // 2. Handle Strings
  if (typeof error === "string") {
    return new Error(getErrorMessage(error));
  }

  // 3. Fallback for unknown objects
  console.error("Unknown Action Error:", error);
  return new Error(APP_ERRORS_ES.UNKNOWN_ERROR);
}
```

**Cuándo Importar:**
```typescript
// ✅ En Server Actions (catch blocks)
import { mapActionError } from '@/core/errors/error-mapping';

try {
  await prisma.client.create({ data });
} catch (error) {
  throw mapActionError(error);
}

// ✅ En componentes de auth
import { getErrorMessage } from '@/core/errors/error-mapping';

const message = getErrorMessage(error.code);
```

**Por Qué Separado:**
- ✅ Centraliza toda la lógica de traducción
- ✅ Detecta automáticamente el tipo de error (Prisma, Better-Auth, custom)
- ✅ Un solo lugar para mantener la lógica de mapeo

---

### 🔗 Relación Entre Archivos

```
┌─────────────────────────────────────────────────────────────┐
│  Server Action                                              │
│  ↓                                                          │
│  throw new Error(APP_ERROR_CODES.PACKAGE_NOT_FOUND)        │ ← error-codes.ts
│  ↓                                                          │
│  catch (error) { throw mapActionError(error); }            │ ← error-mapping.ts
│  ↓                                                          │
│  getErrorMessage("PACKAGE_NOT_FOUND")                      │ ← error-mapping.ts
│  ↓                                                          │
│  Busca en APP_ERRORS_ES["PACKAGE_NOT_FOUND"]               │ ← app-errors.ts
│  ↓                                                          │
│  Retorna: "El paquete no fue encontrado"                   │
│  ↓                                                          │
│  Cliente recibe error.message                              │
│  ↓                                                          │
│  toast.error(error.message)                                │
│  ↓                                                          │
│  Usuario ve: "El paquete no fue encontrado"                │
└─────────────────────────────────────────────────────────────┘
```

---

### 📋 Guía Rápida de Importación

| Archivo | Cuándo Importar | Qué Importar |
|:---|:---|:---|
| **`error-codes.ts`** | Server Actions (validaciones custom) | `APP_ERROR_CODES` |
| **`app-errors.ts`** | Nunca directamente* | - |
| **`auth-errors.ts`** | Nunca directamente* | - |
| **`error-mapping.ts`** | Server Actions (catch) + Auth Components | `mapActionError`, `getErrorMessage` |

*Solo `error-mapping.ts` importa los mensajes para traducir códigos.

---


2. **Escalabilidad**
   - Fácil agregar nuevos dominios (ej: `payment-errors.ts`)
   - Fácil agregar i18n (ej: `app-errors.en.ts`)

3. **Tree-Shaking**
   - Si solo importas `APP_ERROR_CODES`, no incluyes mensajes en el bundle

#### ❌ Argumentos en Contra (Simplificar)

1. **Curva de Aprendizaje**
   - Nuevo dev tiene que entender 4 archivos

2. **Edición de Mensajes**
   - Cambiar un mensaje requiere abrir 2 archivos (código + mensaje)

### Propuesta de Simplificación (Opcional)

#### Opción: Fusionar Códigos y Mensajes

```typescript
// src/core/errors/app-errors.ts
export const APP_ERRORS = {
  USER_ALREADY_EXISTS: {
    code: 'USER_ALREADY_EXISTS',
    message: 'El usuario ya existe'
  },
  PACKAGE_NOT_FOUND: {
    code: 'PACKAGE_NOT_FOUND',
    message: 'El paquete no fue encontrado'
  }
} as const;

// Uso
throw new Error(APP_ERRORS.USER_ALREADY_EXISTS.code);
```

**Pros:**
- ✅ Menos archivos (3 en lugar de 4)
- ✅ Código y mensaje juntos

**Contras:**
- ❌ Bundle más grande (incluye mensajes aunque no los uses)
- ❌ Más difícil agregar i18n

### Recomendación: **Mantener 4 Archivos**

**Por qué:**
- 223 líneas en 4 archivos NO es complejidad excesiva
- La separación facilita i18n futuro
- El tree-shaking mantiene el bundle pequeño
- Es un patrón estándar en proyectos enterprise

---

## 🎯 Guía de Uso por Caso

### Caso 1: Server Actions (CRUD)

```typescript
// ✅ USAR: mapActionError
export async function createClient(data: Input): Promise<Client> {
  try {
    const client = await prisma.client.create({ data });
    return client;
  } catch (error) {
    throw mapActionError(error); // ← Traduce automáticamente
  }
}

// Cliente
try {
  await createClient(data);
} catch (error: any) {
  toast.error(error.message); // ← Ya viene en español
}
```

**Por qué:** `mapActionError` maneja Prisma, Better-Auth, y códigos custom automáticamente.

---

### Caso 2: Auth Client (Login/Registro)

```typescript
// ✅ USAR: getErrorMessage (después de deprecar mapAuthError)
import { getErrorMessage } from '@/core/errors/error-mapping';

const { error } = await authClient.signIn.email({ email, password });

if (error?.code) {
  const message = getErrorMessage(error.code); // ← Traduce código de Better-Auth
  toast.error(message);
}
```

**Por qué:** Better-Auth devuelve códigos directamente, no errores lanzados.

---

### Caso 3: Validaciones Custom en Server

```typescript
// ✅ USAR: APP_ERROR_CODES + throw
import { APP_ERROR_CODES } from '@/core/errors/error-codes';

export async function createSession(data: Input) {
  const package = await prisma.package.findUnique({ where: { id: data.packageId } });
  
  if (!package) {
    throw new Error(APP_ERROR_CODES.PACKAGE_NOT_FOUND); // ← Código
  }
  
  if (package.sessions.length >= package.maxSessions) {
    throw new Error(APP_ERROR_CODES.MAX_SESSIONS_REACHED); // ← Código
  }
  
  // ...
}
```

**Por qué:** Lanzas códigos, `mapActionError` los traduce automáticamente.

---

### Caso 4: Errores de Renderizado (Bugs)

```typescript
// ❌ NO USAR: Ninguna función de error
// ✅ DEJAR QUE: Error Boundary lo atrape

function UserProfile({ user }: { user: User }) {
  // Si user es null, Error Boundary lo maneja
  return <div>{user.name}</div>;
}
```

**Por qué:** Error Boundary maneja bugs de renderizado automáticamente.

---

## 📊 Tabla de Decisión Rápida

| Contexto | Qué Usar | Ejemplo |
|:---|:---|:---|
| **Server Action (catch)** | `mapActionError(error)` | `catch (error) { throw mapActionError(error); }` |
| **Auth Client (error.code)** | `getErrorMessage(code)` | `getErrorMessage(error.code)` |
| **Validación Custom** | `APP_ERROR_CODES.X` | `throw new Error(APP_ERROR_CODES.PACKAGE_NOT_FOUND)` |
| **Cliente (Server Action)** | `error.message` directo | `toast.error(error.message)` |
| **Error de Renderizado** | Nada (Error Boundary) | Dejar que falle |

---

## 🚀 Plan de Acción Recomendado

### Fase 1: Deprecación (Ahora)
1. ✅ Marcar `mapAuthError` como `@deprecated`
2. ✅ Agregar JSDoc a `getErrorMessage` con ejemplos
3. ✅ Documentar en este archivo

### Fase 2: Migración (Gradual)
1. ⏸️ Migrar `login-form.tsx` a `getErrorMessage`
2. ⏸️ Migrar otros componentes de auth (si existen)
3. ⏸️ Verificar que no queden usos de `mapAuthError`

### Fase 3: Eliminación (Futuro)
1. ⏸️ Eliminar función `mapAuthError`
2. ⏸️ Eliminar import en componentes

### Fase 4: Optimización (Opcional)
1. ⏸️ Considerar fusionar archivos si el proyecto no crece
2. ⏸️ Agregar i18n si se requiere multiidioma

---

## 🎓 Conclusión Final

### ¿Es Mucha Complejidad?
**NO.** 4 archivos con 223 líneas es apropiado para un proyecto con:
- 4 módulos de negocio
- Autenticación
- Múltiples fuentes de error (Prisma, Better-Auth, custom)

### ¿Es Eficiente para Free Tier?
**SÍ.** `mapActionError` es O(1) y se ejecuta en memoria:
- ✅ Cero queries a DB
- ✅ <0.01ms de ejecución
- ✅ 2KB de memoria

### ¿Qué Hacer?
1. ✅ **Deprecar `mapAuthError`** (marca como deprecated)
2. ✅ **Mantener arquitectura actual** (no simplificar más)
3. ✅ **Documentar casos de uso** (este archivo)
4. ⏸️ **Migrar gradualmente** a `getErrorMessage`

**Tu arquitectura es sólida, eficiente, y escalable. No cambies nada fundamental.**

