# Auditoría de Fetching Boundaries

**Fecha:** 2025-12-27  
**Objetivo:** Detectar violaciones de fetching boundaries en Server Components y Pages

---

## Resumen Ejecutivo

Se detectaron **2 violaciones críticas** de fetching boundaries:

1. **Dashboard Page** - Overfetching masivo de datos no visibles
2. **Client Detail Page** - Fetching de datos de tabs no visibles inicialmente

---

## 🔴 VIOLACIÓN CRÍTICA #1: Dashboard Page

**Archivo:** `src/app/(dashboard)/dashboard/page.tsx`

### Problema

La query `getDashboardClients()` trae **TODOS** los paquetes de **TODOS** los clientes con **TODAS** sus sessions y payments incluidas.

```ts
// Líneas 18-21
const [data, stats] = await Promise.all([
  getDashboardClients(),
  getDashboardStats(),
]);
```

### Query Actual

**Archivo:** `src/modules/clients/queries/get-dashboard-data.ts` (líneas 17-81)

```ts
export async function getDashboardClients() {
  const clients = await prisma.client.findMany({
    include: {
      packages: {
        include: {
          sessions: true,    // ❌ OVERFETCHING
          payments: true,    // ❌ OVERFETCHING
        },
        orderBy: { startDate: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  // ...
}
```

### Data Innecesaria

La UI del dashboard (`DataTable`) **SOLO** muestra:
- Nombre del cliente
- Edad
- Patología
- Paquete activo (tipo)
- Sesiones (string formateado)
- Estatus del cliente
- Estatus del paquete
- Adeudo del paquete activo
- Siguiente sesión

**NO necesita:**
- ❌ Todos los paquetes históricos (solo necesita el activo)
- ❌ Todas las sessions de todos los paquetes
- ❌ Todos los payments de todos los paquetes
- ❌ Paquetes terminados completos

### Impacto

Con 100 clientes, cada uno con 3 paquetes promedio:
- **300 paquetes** fetched
- **~1,500 sessions** fetched
- **~900 payments** fetched

**Total: ~2,700 registros** cuando solo se necesitan ~100 (uno por cliente).

### Propuesta de Refactor

**Crear nueva query atomizada:**

```ts
// src/modules/clients/queries/get-dashboard-clients-base.ts
export async function getDashboardClientsBase() {
  const clients = await prisma.client.findMany({
    include: {
      packages: {
        where: {
          OR: [
            { status: "Activo" },
            { status: "Adeudo" }
          ]
        },
        include: {
          sessions: {
            select: {
              status: true,
              sessionDate: true,
            },
            where: {
              status: "Pendiente"
            },
            take: 1,
            orderBy: { sessionDate: "asc" }
          },
          payments: {
            select: {
              amount: true,
            }
          }
        },
        take: 1,
        orderBy: { startDate: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  
  // Transform logic here...
}
```

**Beneficios:**
- ✅ Solo trae el paquete activo por cliente
- ✅ Solo trae la siguiente sesión pendiente
- ✅ Solo trae los campos necesarios de payments
- ✅ Reduce requests en ~90%

---

## 🔴 VIOLACIÓN CRÍTICA #2: Client Detail Page

**Archivo:** `src/app/(dashboard)/dashboard/cliente/[id]/page.tsx`

### Problema

El page root fetchea **TODOS** los datos de **TODAS** las tabs, incluyendo tabs que NO están visibles inicialmente.

```ts
// Líneas 21-26
const [client, packages, payments, sessions] = await Promise.all([
  getClientDetail(id),
  getClientPackages(id),
  getClientPayments(id),    // ❌ Tab "history" no visible
  getClientSessions(id),    // ❌ Tab "history" no visible
]);
```

### UI Visible Inicialmente

La tab por defecto es **"info"** (línea 37 de `client-detail-view.tsx`):

```ts
const [activeTab, setActiveTab] = useState("info")
```

**Tab "info" usa:**
- ✅ `client` - Datos básicos del cliente
- ✅ `client.activePackage` - Resumen del paquete activo

**Tab "packages" usa:**
- ✅ `packages` - Lista de paquetes

**Tab "history" usa:**
- ❌ `payments` - **NO VISIBLE INICIALMENTE**
- ❌ `sessions` - **NO VISIBLE INICIALMENTE**

### Data Innecesaria en Initial Load

- ❌ `payments` - Solo se usa en tab "history" (no visible)
- ❌ `sessions` - Solo se usa en tab "history" (no visible)

### Queries Actuales

**1. `getClientPayments()`** - `src/modules/payments/queries/get-client-payments.ts`
```ts
// Trae TODOS los payments del cliente
// Incluye relación con clientPackage
// NO está paginado por defecto
```

**2. `getClientSessions()`** - `src/modules/sessions/queries/get-client-sessions.ts`
```ts
// Trae TODAS las sessions del cliente
// Incluye relación con clientPackage
// NO está paginado por defecto
```

### Propuesta de Refactor

**Opción 1: Lazy Loading (RECOMENDADO)**

Mover el fetching de `payments` y `sessions` a la tab "history":

```ts
// page.tsx - Solo data visible inicialmente
const [client, packages] = await Promise.all([
  getClientDetail(id),
  getClientPackages(id),
]);

return (
  <ClientDetailView
    client={client}
    packages={packages}
    // ❌ NO pasar payments ni sessions
  />
)
```

```tsx
// client-detail-view.tsx - Convertir a Server Component con Suspense
<TabsContent value="history">
  <Suspense fallback={<HistorySkeleton />}>
    <ClientHistoryServer clientId={client.id} packages={packages} />
  </Suspense>
</TabsContent>
```

```tsx
// client-history-server.tsx - Nuevo Server Component
export async function ClientHistoryServer({ clientId, packages }) {
  const [payments, sessions] = await Promise.all([
    getClientPayments(clientId),
    getClientSessions(clientId),
  ]);
  
  return (
    <ClientHistory
      clientId={clientId}
      packages={packages}
      payments={payments}
      sessions={sessions}
    />
  );
}
```

**Opción 2: Client-Side Fetching**

Si se prefiere mantener Client Components:

```tsx
// client-detail-view.tsx
useEffect(() => {
  if (activeTab === "history" && !historyDataLoaded) {
    fetchHistoryData();
  }
}, [activeTab]);
```

**Beneficios:**
- ✅ Reduce initial load en ~50%
- ✅ Solo fetchea cuando el usuario navega a "history"
- ✅ Cumple con fetching boundaries
- ✅ Mejor UX (faster initial render)

---

## 🟡 VIOLACIÓN MENOR #3: getClientDetail Query

**Archivo:** `src/modules/clients/queries/get-client-detail.ts`

### Problema

Esta query trae **TODOS** los paquetes con **TODAS** sus sessions y payments, pero solo usa el paquete activo para calcular el resumen.

```ts
// Líneas 20-33
const client = await prisma.client.findUnique({
  where: { id: clientId },
  include: {
    packages: {
      include: {
        sessions: true,    // ❌ Solo necesita el activo
        payments: true,    // ❌ Solo necesita el activo
      },
      orderBy: {
        startDate: "desc",
      },
    },
  },
});
```

### Data Innecesaria

- ❌ Paquetes históricos completos (solo necesita metadata para calcular totalDebt)
- ❌ Sessions de paquetes no activos
- ❌ Payments de paquetes no activos (excepto para totalDebt)

### Propuesta de Refactor

**Crear query específica para client base + active package:**

```ts
// src/modules/clients/queries/get-client-base.ts
export async function getClientBase(clientId: string) {
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      packages: {
        where: {
          OR: [
            { status: "Activo" },
            { status: "Adeudo" }
          ]
        },
        include: {
          sessions: true,
          payments: true,
        },
        take: 1,
        orderBy: { startDate: "desc" },
      },
    },
  });
  
  // Calculate active package summary
  // ...
}

// src/modules/clients/queries/get-client-total-debt.ts
export async function getClientTotalDebt(clientId: string) {
  const packages = await prisma.clientPackage.findMany({
    where: { clientId },
    select: {
      totalPrice: true,
      payments: {
        select: {
          amount: true,
        }
      }
    }
  });
  
  return packages.reduce((sum, pkg) => {
    const paid = pkg.payments.reduce((s, p) => s + p.amount, 0);
    return sum + (pkg.totalPrice - paid);
  }, 0);
}
```

---

## 🟢 QUERIES CORRECTAS

### ✅ `getDashboardStats()`

**Archivo:** `src/modules/clients/queries/get-dashboard-data.ts` (líneas 83-118)

**Por qué está bien:**
- Solo trae agregaciones (counts, sums)
- No trae relaciones innecesarias
- Data específica para stats cards visibles
- Queries optimizadas con `count()` y `aggregate()`

### ✅ `getClientPackages()` (con advertencia)

**Archivo:** `src/modules/packages/queries/get-client-packages.ts`

**Por qué está bien:**
- Trae solo los paquetes del cliente
- Incluye sessions y payments porque se usan para calcular el estado de cada paquete
- Data visible en la tab "packages"

**Advertencia:**
- Debería estar paginado para clientes con muchos paquetes históricos
- Considerar separar en `getClientPackagesActive()` y `getClientPackagesHistory()`

---

## Resumen de Refactors Propuestos

### Prioridad ALTA

1. **Dashboard Page**
   - Crear `getDashboardClientsBase()` que solo traiga paquete activo
   - Reducir overfetching en ~90%

2. **Client Detail Page**
   - Implementar lazy loading para tab "history"
   - Mover fetching de `payments` y `sessions` a cuando se active la tab
   - Reducir initial load en ~50%

### Prioridad MEDIA

3. **getClientDetail Query**
   - Dividir en `getClientBase()` + `getClientTotalDebt()`
   - Solo traer paquete activo con sus relaciones

### Prioridad BAJA

4. **Paginación en getClientPackages**
   - Implementar paginación real
   - Separar paquetes activos de históricos

---

## Métricas de Impacto Estimadas

### Antes del Refactor
- Dashboard: ~2,700 registros fetched
- Client Detail: ~150 registros fetched (promedio)
- **Total por navegación completa:** ~2,850 registros

### Después del Refactor
- Dashboard: ~300 registros fetched
- Client Detail (initial): ~50 registros fetched
- Client Detail (history tab): ~100 registros fetched (lazy)
- **Total por navegación completa:** ~450 registros

**Reducción:** ~84% menos requests a DB

---

## Conclusión

Las violaciones detectadas son **críticas** y afectan directamente:
- ✅ Performance del dashboard
- ✅ Tiempo de carga inicial
- ✅ Costos de DB (free tier)
- ✅ Escalabilidad

**Recomendación:** Implementar los refactors en orden de prioridad antes de agregar nuevas features.
