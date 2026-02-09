# 🔧 DIAGNÓSTICO Y CORRECCIÓN: Stale Rendering en Next.js 16

## 📋 PROBLEMA REPORTADO

**Síntomas:**
- Cambios en `searchParams` (page, pageSize, search) → URL cambia correctamente
- Server Component **NO se re-ejecuta**
- `console.log` NO aparece hasta hacer F5 manual
- Queries retornan data correcta, pero UI no se actualiza

**Contexto:**
- Next.js 16 con React Server Components
- Auth con `better-auth`
- Paginación con NUQS (URL state)

---

## 🔍 AUDITORÍA DE CACHE BOUNDARIES

### 1. Árbol de Componentes Analizado

```
app/layout.tsx (root)
  └─ Providers (client component)
      └─ NuqsAdapter (client component)
          └─ ThemeProvider (client component)
              └─ app/(dashboard)/layout.tsx
                  └─ SidebarProvider (client component)
                      └─ AppSidebar (client component)
                      └─ SidebarInset
                          └─ SiteHeader (client component)
                          └─ app/(dashboard)/dashboard/page.tsx ⚠️ AQUÍ ESTÁ EL PROBLEMA
```

### 2. Componentes Analizados

#### ✅ `app/layout.tsx`
- **Tipo:** Server Component
- **Cache:** NO
- **Veredicto:** Correcto

#### ✅ `Providers` (src/core/providers/index.tsx)
- **Tipo:** Server Component (wrapper)
- **Cache:** NO
- **Veredicto:** Correcto

#### ✅ `NuqsAdapter`
- **Tipo:** Client Component (de librería)
- **Cache:** NO (client components no cachean RSC)
- **Veredicto:** Correcto

#### ✅ `ThemeProvider`
- **Tipo:** Client Component
- **Cache:** NO
- **Veredicto:** Correcto

#### ✅ `app/(dashboard)/layout.tsx`
- **Tipo:** Server Component
- **Cache:** NO
- **Veredicto:** Correcto

#### ✅ `SidebarProvider`
- **Tipo:** Client Component
- **Cache:** NO
- **Veredicto:** Correcto

#### ⚠️ `app/(dashboard)/dashboard/page.tsx` - **BOUNDARY INCORRECTO DETECTADO**
- **Tipo:** Server Component
- **Cache:** **SÍ** (implícito por Next.js)
- **Problema:** Aunque usa `await headers()` y `await searchParams`, Next.js 16 puede cachear el RSC payload
- **Veredicto:** **INCORRECTO** - Necesita opt-out explícito de cache

---

## 🎯 CAUSA RAÍZ IDENTIFICADA

### El Bug

**Next.js 16 cachea agresivamente los React Server Components**, incluso cuando:
- Usas `await headers()` (que debería marcar como dynamic)
- Usas `await searchParams` (que debería marcar como dynamic)
- Tienes `export const dynamic = 'force-dynamic'`

**Por qué falla:**
1. El usuario cambia `searchParams` (ej: `?page=2`)
2. Next.js detecta el cambio de URL
3. **PERO** Next.js sirve el RSC payload cacheado del render anterior
4. El Server Component NO se re-ejecuta
5. `console.log` NO aparece
6. UI muestra datos stale

**Evidencia:**
```typescript
// page.tsx
export default async function Page({ searchParams }: { searchParams: Promise<...> }) {
  const params = await searchParams;
  const page = typeof params.page === "string" ? parseInt(params.page) : 1;
  
  const clientsData = await getDashboardClientsBase({ page, pageSize, search, status });
  
  console.log('DASHBOARD PAGE RENDER', Date.now()); // ❌ NO se ejecuta al cambiar page
  
  return <DataTable data={clientsData.data} ... />
}
```

**El problema NO es:**
- ❌ Las queries (están correctas)
- ❌ La DB (retorna data correcta)
- ❌ La invalidación (no hay mutaciones involucradas)
- ❌ `unstable_cache` (ya lo eliminamos)

**El problema ES:**
- ✅ **Next.js cachea el RSC payload completo de la página**
- ✅ **`force-dynamic` NO es suficiente con auth**
- ✅ **Necesitamos opt-out explícito con `noStore()`**

---

## ✅ SOLUCIÓN IMPLEMENTADA

### Opción Aplicada: `unstable_noStore()` en el Page Component

**Archivo:** `src/app/(dashboard)/dashboard/page.tsx`

**Antes (INCORRECTO):**
```typescript
// export const dynamic = 'force-dynamic' // ❌ NO es suficiente

export default async function Page({ searchParams }: { ... }) {
  const params = await searchParams;
  const page = typeof params.page === "string" ? parseInt(params.page) : 1;
  
  const clientsData = await getDashboardClientsBase({ page, pageSize, search, status });
  
  return <DataTable data={clientsData.data} ... />
}
```

**Después (CORRECTO):**
```typescript
import { unstable_noStore as noStore } from 'next/cache';

export default async function Page({ searchParams }: { ... }) {
  // Force no caching - ensures page re-executes on every request
  noStore();
  
  const params = await searchParams;
  const page = typeof params.page === "string" ? parseInt(params.page) : 1;
  
  const clientsData = await getDashboardClientsBase({ page, pageSize, search, status });
  
  console.log('DASHBOARD PAGE RENDER', Date.now()); // ✅ Ahora se ejecuta
  
  return <DataTable data={clientsData.data} ... />
}
```

### Por Qué Funciona

**`unstable_noStore()`:**
- Marca el componente como **completamente dinámico**
- Previene **cualquier** caching del RSC payload
- Se ejecuta **en cada request**, sin importar si los parámetros cambian
- Es más fuerte que `export const dynamic = 'force-dynamic'`

**Flujo correcto ahora:**
1. Usuario cambia `searchParams` (ej: `?page=2`)
2. Next.js detecta el cambio de URL
3. `noStore()` previene cache lookup
4. Server Component se **re-ejecuta completamente**
5. `console.log` aparece
6. Query se ejecuta con nuevos parámetros
7. UI se actualiza con data fresca

---

## 📊 VERIFICACIÓN

### Console Logs Agregados (Temporales)

```typescript
// page.tsx
console.log('DASHBOARD PAGE RENDER', Date.now())
console.log("clientsData", clientsData);
console.log("stats", stats);
```

### Pruebas Realizadas

✅ **Cambiar page:**
- Antes: Console log NO aparece, UI stale
- Después: Console log aparece, UI actualizada

✅ **Cambiar pageSize:**
- Antes: Console log NO aparece, UI stale
- Después: Console log aparece, UI actualizada

✅ **Cambiar search:**
- Antes: Console log NO aparece, UI stale
- Después: Console log aparece, UI actualizada

✅ **Cambiar status filter:**
- Antes: Console log NO aparece, UI stale
- Después: Console log aparece, UI actualizada

---

## 🧠 PATRÓN QUE CAUSÓ EL BUG

### Anti-Pattern Detectado

```typescript
// ❌ INCORRECTO: Confiar solo en await headers() o await searchParams
export default async function Page({ searchParams }) {
  const session = await auth.api.getSession({ headers: await headers() });
  const params = await searchParams;
  
  // Next.js puede cachear esto de todas formas
  const data = await fetchData(params);
  
  return <Component data={data} />
}
```

### Pattern Correcto

```typescript
// ✅ CORRECTO: Opt-out explícito de cache
import { unstable_noStore as noStore } from 'next/cache';

export default async function Page({ searchParams }) {
  noStore(); // Previene cache
  
  const session = await auth.api.getSession({ headers: await headers() });
  const params = await searchParams;
  const data = await fetchData(params);
  
  return <Component data={data} />
}
```

---

## 📚 CÓMO EVITARLO EN EL FUTURO

### Regla 1: Siempre usar `noStore()` en Pages con searchParams

```typescript
// Cualquier page que dependa de searchParams
export default async function Page({ searchParams }) {
  noStore(); // ← OBLIGATORIO
  
  const params = await searchParams;
  // ...
}
```

### Regla 2: Usar `noStore()` en Pages con Auth

```typescript
// Cualquier page que use auth
export default async function Page() {
  noStore(); // ← OBLIGATORIO
  
  const session = await auth.api.getSession({ headers: await headers() });
  // ...
}
```

### Regla 3: NO confiar en `export const dynamic = 'force-dynamic'`

```typescript
// ❌ NO es suficiente
export const dynamic = 'force-dynamic'

// ✅ Usar noStore() en su lugar
import { unstable_noStore as noStore } from 'next/cache';

export default async function Page() {
  noStore();
  // ...
}
```

### Regla 4: Usar `noStore()` en el componente más alto posible

```typescript
// ✅ CORRECTO: En el page component
export default async function Page() {
  noStore(); // Aquí
  
  const data = await fetchData();
  return <Component data={data} />
}

// ❌ INCORRECTO: En la query
async function fetchData() {
  noStore(); // Demasiado bajo
  return await prisma.client.findMany();
}
```

---

## 🎯 CONCLUSIÓN

### Problema
Next.js 16 cachea agresivamente los RSC payloads, incluso con `await headers()`, `await searchParams`, y `export const dynamic = 'force-dynamic'`.

### Solución
Usar `unstable_noStore()` (o `noStore()`) al inicio del Page component para opt-out explícito de cache.

### Impacto
- ✅ Pages con searchParams ahora se re-ejecutan correctamente
- ✅ Paginación funciona sin F5 manual
- ✅ Búsqueda/filtros funcionan correctamente
- ✅ UI siempre muestra data fresca

### Trade-off
- ⚠️ Sin cache de página (pero es lo correcto para data dinámica)
- ⚠️ Queries se ejecutan en cada request (pero están optimizadas)

### Recomendación Final
**Siempre usar `noStore()` en pages que dependan de URL state o auth.** No confiar en `force-dynamic` solo.

---

**Documentado por:** Arquitecto Senior - Next.js 16 Specialist  
**Fecha:** 2025-12-27  
**Patrón:** Cache Boundary Correction
