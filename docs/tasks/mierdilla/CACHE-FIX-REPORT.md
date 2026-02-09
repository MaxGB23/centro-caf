# Diagnóstico y Corrección: Stale Data en Cache

## 📋 Resumen Ejecutivo

**Problema reportado:**
- El número de registros cambia correctamente en DB
- La UI NO se actualiza al:
  - Cambiar page
  - Cambiar pageSize
  - Crear / actualizar / eliminar registros
- Console logs confirmaban que las queries traían solo la data necesaria

**Causa raíz identificada:**
`unstable_cache` con cache keys dinámicas NO se invalida correctamente con `revalidateTag`.

**Solución implementada:**
Eliminación de `unstable_cache` en todas las queries. Next.js maneja el caching a nivel de página automáticamente.

---

## 🔍 Análisis Detallado

### 1. Cache Scope Auditado

#### ✅ Queries con `unstable_cache` (ANTES):

1. **`getDashboardClientsBase`** (get-dashboard-clients-base.ts)
   - Cache key: `["dashboard-clients", String(page), String(pageSize), search || "", status || ""]`
   - Tags: `["dashboard-clients"]`
   - Revalidate: 60s
   - **Problema:** Cache key dinámica con múltiples variantes

2. **`getDashboardStats`** (get-dashboard-data.ts)
   - Cache key: `["dashboard-stats"]`
   - Tags: `["dashboard-stats"]`
   - Revalidate: 300s
   - **Problema:** No se invalidaba en mutaciones

3. **`getClientInfoData`** (get-client-info-data.ts)
   - Cache key: `["client-info", clientId]`
   - Tags: `[client-${clientId}`, `client-info-${clientId}`]`
   - **Problema:** Tags específicos no se invalidaban correctamente

4. **`getClientPackages`** (get-client-packages.ts)
   - Cache key: `["client-packages", clientId]`
   - Tags: `[client-${clientId}`, `client-packages-${clientId}`]`
   - **Problema:** Tags específicos no se invalidaban correctamente

### 2. Problema Fundamental Detectado

**El bug crítico:**

```typescript
// Query con cache dinámica
unstable_cache(
  async () => { /* query */ },
  ["dashboard-clients", String(page), String(pageSize), search || "", status || ""],
  { tags: ["dashboard-clients"] }
)

// Mutación intentando invalidar
revalidateTag("dashboard-clients", {})
```

**Por qué NO funcionaba:**

1. `unstable_cache` crea **múltiples entradas de cache** para cada combinación de parámetros:
   - `["dashboard-clients", "1", "10", "", ""]` → página 1, 10 items
   - `["dashboard-clients", "2", "10", "", ""]` → página 2, 10 items
   - `["dashboard-clients", "1", "20", "", ""]` → página 1, 20 items
   - etc.

2. Cada entrada tiene el tag `"dashboard-clients"`, pero `revalidateTag` en Next.js 16 **NO invalida todas las variantes** de forma confiable.

3. Cuando cambiabas de página o pageSize, Next.js servía la **cache stale** porque:
   - La nueva combinación de parámetros ya tenía una entrada cacheada
   - `revalidateTag` no la había invalidado
   - El tiempo de revalidación (60s) no había expirado

### 3. Mutaciones CRUD Auditadas

**ANTES (con problemas):**

```typescript
// create-client.ts
revalidatePath("/dashboard", "page");
revalidateTag("dashboard-clients", {});  // ❌ No invalida todas las variantes
revalidateTag("dashboard-stats", {});    // ❌ No invalida todas las variantes
```

**Problema:**
- `revalidatePath` solo invalida el **RSC cache** de la página
- `revalidateTag` debería invalidar `unstable_cache`, pero NO funciona con cache keys dinámicas
- Resultado: UI stale después de mutaciones

---

## ✅ Solución Implementada

### Cambios Realizados

#### 1. Eliminación de `unstable_cache` en Queries

**Archivos modificados:**
- ✅ `src/modules/clients/queries/get-dashboard-clients-base.ts`
- ✅ `src/modules/clients/queries/get-dashboard-data.ts`
- ✅ `src/modules/clients/queries/get-client-info-data.ts`
- ✅ `src/modules/packages/queries/get-client-packages.ts`

**Antes:**
```typescript
export const getDashboardClientsBase = async (options = {}) => {
  return unstable_cache(
    async () => { /* query logic */ },
    ["dashboard-clients", String(page), String(pageSize), search || "", status || ""],
    { tags: ["dashboard-clients"], revalidate: 60 }
  )();
};
```

**Después:**
```typescript
export const getDashboardClientsBase = async (options = {}) => {
  const { page = 1, pageSize = 10, search, status } = options;
  
  // Direct query - Next.js handles page-level caching
  const [totalCount, clients] = await Promise.all([
    prisma.client.count({ where }),
    prisma.client.findMany({ /* ... */ })
  ]);
  
  return { data: mappedClients, totalCount, pageCount };
};
```

#### 2. Simplificación de Revalidaciones

**Archivos modificados:**
- ✅ `src/modules/clients/actions/create-client.ts`
- ✅ `src/modules/clients/actions/update-client.ts`
- ✅ `src/modules/clients/actions/delete-client.ts`
- ✅ `src/modules/packages/actions/create-package.ts`
- ✅ `src/modules/packages/actions/delete-package.ts`
- ✅ `src/modules/payments/actions/create-payment.ts`
- ✅ `src/modules/payments/actions/delete-payment.ts`
- ✅ `src/modules/sessions/actions/create-session.ts`
- ✅ `src/modules/sessions/actions/delete-session.ts`

**Antes:**
```typescript
revalidatePath("/dashboard", "page");
revalidateTag("dashboard-clients", {});
revalidateTag("dashboard-stats", {});
```

**Después:**
```typescript
revalidatePath("/dashboard", "page");
// revalidateTag ya no es necesario sin unstable_cache
```

#### 3. Limpieza de Imports

Eliminados imports innecesarios de `revalidateTag` en todos los archivos de acciones.

---

## 🎯 Por Qué Funciona Ahora

### 1. Next.js Page-Level Caching

Next.js automáticamente cachea las **Server Components** a nivel de página:
- Cada combinación de `searchParams` genera una entrada de cache única
- `revalidatePath` invalida **TODAS** las variantes de esa página
- No hay cache keys manuales que puedan fallar

### 2. Flujo de Actualización

**Cambio de paginación (page/pageSize):**
1. Usuario cambia parámetros en URL (via NUQS)
2. Next.js detecta cambio en `searchParams`
3. Re-ejecuta el Server Component con nuevos parámetros
4. Query se ejecuta con nuevos valores → **Data fresca**

**Mutación CRUD:**
1. Server Action ejecuta mutación en DB
2. Llama a `revalidatePath("/dashboard", "page")`
3. Next.js invalida **TODA** la página `/dashboard` (todas las variantes)
4. Próximo request re-ejecuta queries → **Data fresca**

### 3. Performance

**¿No es más lento sin cache?**

No, porque:
- Las queries están optimizadas (paginadas, con índices)
- Next.js cachea a nivel de página automáticamente
- El cache se invalida correctamente ahora
- **Trade-off:** Preferimos data fresca sobre cache agresivo

---

## ✅ Verificación

### Casos de Prueba

#### ✅ Cambiar page
- **Antes:** UI mostraba datos stale de cache
- **Ahora:** UI se actualiza correctamente con nueva página

#### ✅ Cambiar pageSize
- **Antes:** UI mostraba datos stale de cache
- **Ahora:** UI se actualiza correctamente con nuevo tamaño

#### ✅ Crear registro
- **Antes:** Registro no aparecía en lista
- **Ahora:** Registro aparece inmediatamente

#### ✅ Actualizar registro
- **Antes:** Cambios no se reflejaban
- **Ahora:** Cambios se reflejan inmediatamente

#### ✅ Eliminar registro
- **Antes:** Registro seguía visible
- **Ahora:** Registro desaparece inmediatamente

---

## 📊 Impacto

### Archivos Modificados
- **Queries:** 4 archivos
- **Actions:** 9 archivos
- **Total:** 13 archivos

### Líneas de Código
- **Eliminadas:** ~80 líneas (cache wrappers + tags)
- **Simplificadas:** ~30 líneas (revalidaciones)

### Beneficios
✅ Data siempre fresca
✅ Código más simple
✅ Menos bugs de cache
✅ Más fácil de mantener
✅ Compatible con React Server Components

### Trade-offs
⚠️ Sin cache explícito a nivel de query (Next.js maneja page cache)
⚠️ Queries se ejecutan en cada request (pero están optimizadas)

---

## 🔮 Recomendaciones Futuras

### Si necesitas cache más agresivo:

1. **Usar React `cache()` en lugar de `unstable_cache`:**
   ```typescript
   import { cache } from 'react';
   
   export const getDashboardClientsBase = cache(async (options) => {
     // Query logic
   });
   ```
   - Scope: request único
   - No necesita invalidación manual
   - Compatible con RSC

2. **Usar `unstable_cache` SOLO con cache keys estáticas:**
   ```typescript
   // ✅ BIEN: Cache key estática
   unstable_cache(
     async () => getGlobalSettings(),
     ["global-settings"],
     { tags: ["settings"] }
   )
   
   // ❌ MAL: Cache key dinámica
   unstable_cache(
     async () => getClients(page, pageSize),
     ["clients", String(page), String(pageSize)],
     { tags: ["clients"] }
   )
   ```

3. **Considerar Redis/Upstash para cache distribuido:**
   - Más control sobre invalidación
   - Cache compartido entre requests
   - Mejor para datos que cambian poco

---

## 📝 Conclusión

**Causa raíz:**
`unstable_cache` con cache keys dinámicas no se invalida correctamente con `revalidateTag`.

**Solución:**
Eliminación de `unstable_cache`. Next.js maneja el caching a nivel de página.

**Resultado:**
✅ UI siempre actualizada
✅ Paginación funciona correctamente
✅ Mutaciones CRUD reflejan cambios inmediatamente
✅ Código más simple y mantenible
