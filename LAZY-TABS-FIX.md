# 🔧 DIAGNÓSTICO Y CORRECCIÓN: Stale Data en Lazy Tabs

## 📋 PROBLEMA REPORTADO

**Síntomas:**
- Al crear/eliminar paquetes, sesiones o pagos, la pestaña **"Info"** se actualiza correctamente.
- Sin embargo, las pestañas **"Paquetes"** e **"Historial"** NO muestran los cambios hasta hacer F5 manual.
- Las mutaciones en DB se ejecutan correctamente y llaman a `revalidatePath`.

**Contexto:**
- Next.js 16 con React Server Components
- Tabs implementadas con lazy fetching (client-side `fetch` en `useEffect`).

---

## 🔍 AUDITORÍA DE TABS Y FETCHING

### 1. Análisis de Boundary y Lifecycle

#### ✅ Pestaña "Info" (Funcionaba)
- **Tipo:** Renderizada directamente con props del Page (Server Component).
- **Fetch:** En el Page Load (Server-side).
- **Veredicto:** Cada vez que `revalidatePath` se ejecuta, el Page se re-renderiza, obtiene data fresca de la DB y la pasa por props. La UI se actualiza automáticamente.

#### ❌ Pestaña "Paquetes" e "Historial" (NO funcionaban)
- **Tipo:** Client Component Fetching (`useEffect` + `useState`).
- **Fetch:** Client-side al activar la pestaña.
- **Lifecycle Bug:** 
    1. El componente `ClientDetailView` mantenía la data en su `useState`.
    2. Su `useEffect` solo disparaba el fetch si la data era `null`.
    3. Al ejecutar una mutación, `revalidatePath` refresca el subárbol del servidor, pero **Next.js mantiene el estado local (`useState`)** de los Client Components ya montados para preservar la interactividad.
    4. El estado `packages` o `historyData` NO volvía a ser `null`, por lo que el `useEffect` nunca se re-ejecutaba.
    5. La data quedaba "atrapada" en un boundary de cliente obsoleto.

---

## 🎯 CAUSA RAÍZ IDENTIFICADA

**El "Client Boundary" era demasiado opaco.**
El estado de las pestañas secundarias estaba desacoplado del sistema de invalidación de Next.js. El servidor invalidaba la ruta, pero el cliente ignoraba la invalidación porque dependía de un estado interno persistente.

---

## ✅ SOLUCIÓN IMPLEMENTADA (Opción A: RSC Tabs)

Se ha migrado el fetching de las pestañas al servidor, sincronizándolo con el estado de la URL.

### 1. Sincronización con URL (NUQS)
Se movió el estado `activeTab` de un `useState` local a la URL.
```tsx
const [activeTab, setActiveTab] = useQueryState("tab", {
  defaultValue: "info",
  shallow: false, // 🎯 CRÍTICO: Indica a Next.js que debe re-renderizar el Server Component al cambiar de tab
})
```

### 2. Server-Side Lazy Fetching
El Page ahora es responsable de orquestar el fetching basado en la pestaña activa. Sigue siendo "lazy" porque el servidor solo consulta lo necesario para la pestaña visible.

**Archivo:** `src/app/(dashboard)/dashboard/cliente/[id]/page.tsx`
```typescript
const { tab = "info" } = await searchParams;

// Fetch solo si la pestaña lo requiere
let packages = null;
if (tab === "packages" || tab === "history") {
  packages = await getClientPackages(id);
}
```

### 3. Eliminación de Estado Cliente Obsoleto
Se eliminaron los `useState` y `useEffect` de data-fetching en `ClientDetailView.tsx`. Ahora el componente es puramente representativo (Stateless con respecto a la data principal), lo que garantiza que siempre renderice lo que el servidor le envía.

---

## 📊 VERIFICACIÓN

### Flujo de Trabajo Actual (Post-Fix):

1. **Usuario añade un Pago** (estando en la pestaña Historial).
2. **Server Action** ejecuta el write en DB.
3. **`revalidatePath("/dashboard/cliente/[id]")`** se ejecuta.
4. **Next.js invalida** el cache de esa ruta.
5. **Server Page** se re-ejecuta inmediatamente.
6. Como la URL tiene `?tab=history`, el servidor ejecuta `getClientPayments(id)` y obtiene la data fresca.
7. El servidor envía el nuevo RSC payload al navegador.
8. **Client Component** recibe nuevas props y se actualiza al instante. **Sin F5.**

---

## 🧠 LECCIÓN PARA EL FUTURO

**Pattern Detectado (BUG):**
```tsx
// ❌ Evitar gestionar listas dinámicas en useState si dependen de Server Actions globales
{activeTab === 'packages' && packages === null && <Loading />}
```

**Pattern Recomendado:**
Para tabs con datos que pueden cambiar mediante mutaciones CRUD, prefiere **URL-based tabs con Server Side Fetching**. Esto integra las pestañas en el ciclo de vida nativo de Next.js (Revalidate -> Fetch -> Render), eliminando la necesidad de sincronización manual de estados.

---

**Documentado por:** Arquitecto Senior - RSC & Cache Specialist  
**Fecha:** 2025-12-27  
**Solución:** Server-Side Lazy Tabs
