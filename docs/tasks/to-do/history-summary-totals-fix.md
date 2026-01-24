# 🐛 Problema: Totales incorrectos en HistorySummary

## 📋 Descripción del problema

En el componente `HistorySummary` (ubicado en `src/modules/clients/components/details/history-summary.tsx`), las cards que muestran los totales del cliente están calculándose basándose únicamente en los datos paginados que se muestran en las tablas, no en los datos totales del cliente.

### Ubicación del problema

**Archivo:** `src/modules/clients/components/details/client-history.tsx`

```tsx
<HistorySummary
  totalEarnings={payments.reduce((sum: number, p: any) => sum + p.amount, 0)}  // ❌ Solo suma payments visibles
  totalSessions={sessions.length}                                               // ❌ Solo cuenta sessions visibles
  totalPackages={packages.length}                                               // ✅ Este está correcto
/>
```

### Flujo actual de datos

1. **Page.tsx** (`src/app/(dashboard)/dashboard/cliente/[id]/page.tsx`):
   - Carga inicialmente solo 5 registros de pagos y sesiones (líneas 39-40)
   - Pasa estos datos limitados a `ClientDetailView`

2. **ClientHistory** (`client-history.tsx`):
   - Recibe los datos iniciales limitados
   - Calcula los totales basándose en estos datos parciales (líneas 123-124)
   - Cuando el usuario hace clic en "Mostrar todo", carga los datos completos pero **NO recalcula los totales**

3. **HistorySummary** (`history-summary.tsx`):
   - Simplemente muestra los valores que recibe como props
   - No tiene lógica de cálculo propia

---

## 🎯 Opciones de solución

### **Opción 1: Agregar queries separadas para totales (RECOMENDADA) ⭐**

**Descripción:**
Crear queries específicas que calculen los totales directamente en la base de datos, independientes de la paginación.

**Implementación:**

#### 1. Crear nuevas queries para totales

**Archivo:** `src/modules/clients/queries/get-client-totals.ts` (nuevo)

```typescript
import { db } from "@/core/db"

export async function getClientTotals(clientId: string) {
  const [paymentsTotal, sessionsTotal, packagesTotal] = await Promise.all([
    // Total de ganancias (suma de todos los pagos)
    db.payment.aggregate({
      where: {
        package: {
          clientId
        }
      },
      _sum: {
        amount: true
      }
    }),
    
    // Total de sesiones
    db.session.count({
      where: {
        package: {
          clientId
        }
      }
    }),
    
    // Total de paquetes
    db.package.count({
      where: {
        clientId
      }
    })
  ])

  return {
    totalEarnings: paymentsTotal._sum.amount ?? 0,
    totalSessions: sessionsTotal,
    totalPackages: packagesTotal
  }
}
```

#### 2. Modificar page.tsx para obtener totales

**Archivo:** `src/app/(dashboard)/dashboard/cliente/[id]/page.tsx`

```typescript
import { getClientTotals } from "@/modules/clients/queries/get-client-totals"

// ... dentro de la función
if (tab === "history") {
  const [historyPackages, payments, sessions, totals] = await Promise.all([
    getClientPackages(id),
    getClientPayments(id, { limit: 6 }),
    getClientSessions(id, { limit: 6 }),
    getClientTotals(id)  // ✅ Nueva query
  ])

  const hasMorePayments = payments.length > 5
  const hasMoreSessions = sessions.length > 5

  historyData = {
    packages: historyPackages,
    payments: payments.slice(0, 5),
    sessions: sessions.slice(0, 5),
    hasMorePayments,
    hasMoreSessions,
    totals  // ✅ Agregar totales
  }
}
```

#### 3. Actualizar interfaces y componentes

**Archivo:** `src/modules/clients/components/details/client-detail-view.tsx`

```typescript
interface ClientDetailViewProps {
  // ...
  initialHistory?: {
    packages: any[]
    payments: any[]
    sessions: any[]
    hasMorePayments: boolean
    hasMoreSessions: boolean
    totals?: {  // ✅ Agregar totals
      totalEarnings: number
      totalSessions: number
      totalPackages: number
    }
  } | null
}
```

**Archivo:** `src/modules/clients/components/details/client-history.tsx`

```typescript
interface ClientHistoryProps {
  clientId: string
  packages: any[]
  payments: any[]
  sessions: any[]
  hasMorePayments: boolean
  hasMoreSessions: boolean
  totals?: {  // ✅ Agregar totals
    totalEarnings: number
    totalSessions: number
    totalPackages: number
  }
}

export function ClientHistory({ 
  clientId, 
  packages, 
  payments: initialPayments, 
  sessions: initialSessions, 
  hasMorePayments, 
  hasMoreSessions,
  totals  // ✅ Recibir totals
}: ClientHistoryProps) {
  // ...
  
  return (
    <div className="space-y-6">
      {/* ... */}
      
      <HistorySummary
        totalEarnings={totals?.totalEarnings ?? 0}  // ✅ Usar totals de DB
        totalSessions={totals?.totalSessions ?? 0}  // ✅ Usar totals de DB
        totalPackages={totals?.totalPackages ?? packages.length}  // ✅ Usar totals de DB
      />
      
      {/* ... */}
    </div>
  )
}
```

**✅ Ventajas:**
- **Precisión absoluta**: Los totales siempre reflejan los datos reales de la DB
- **Performance óptima**: Las queries de agregación son muy eficientes
- **Separación de responsabilidades**: Los totales no dependen de la paginación
- **Escalabilidad**: Funciona bien incluso con miles de registros
- **Simplicidad**: No requiere lógica compleja en el cliente

**❌ Desventajas:**
- Requiere una query adicional (pero es muy ligera)
- Necesita modificar varios archivos

---

### **Opción 2: Recalcular totales al expandir**

**Descripción:**
Actualizar los totales cuando se cargan todos los datos con "Mostrar todo".

**Implementación:**

```typescript
// En client-history.tsx
const [totals, setTotals] = useState({
  totalEarnings: payments.reduce((sum, p) => sum + p.amount, 0),
  totalSessions: sessions.length,
  totalPackages: packages.length
})

const loadFullPayments = async () => {
  setIsPaymentsLoading(true)
  try {
    const fullPayments = await getFullClientPaymentsAction(clientId)
    setPayments(fullPayments)
    setIsPaymentsExpanded(true)
    
    // ✅ Recalcular totales
    setTotals(prev => ({
      ...prev,
      totalEarnings: fullPayments.reduce((sum, p) => sum + p.amount, 0)
    }))
  } catch (error) {
    console.error("Failed to load full payments", error)
  } finally {
    setIsPaymentsLoading(false)
  }
}

const loadFullSessions = async () => {
  setIsSessionsLoading(true)
  try {
    const fullSessions = await getFullClientSessionsAction(clientId)
    setSessions(fullSessions)
    setIsSessionsExpanded(true)
    
    // ✅ Recalcular totales
    setTotals(prev => ({
      ...prev,
      totalSessions: fullSessions.length
    }))
  } catch (error) {
    console.error("Failed to load full sessions", error)
  } finally {
    setIsSessionsLoading(false)
  }
}
```

**✅ Ventajas:**
- No requiere queries adicionales
- Cambios mínimos en el código

**❌ Desventajas:**
- **Los totales son incorrectos hasta que el usuario haga clic en "Mostrar todo"**
- Mala UX: el usuario ve datos incorrectos inicialmente
- No funciona si el usuario nunca expande las tablas
- Los totales dependen del estado de expansión

---

### **Opción 3: Cargar todos los datos desde el inicio**

**Descripción:**
Eliminar la paginación y cargar todos los datos desde el principio.

**Implementación:**

```typescript
// En page.tsx
if (tab === "history") {
  const [historyPackages, payments, sessions] = await Promise.all([
    getClientPackages(id),
    getClientPayments(id),  // ❌ Sin límite
    getClientSessions(id)   // ❌ Sin límite
  ])

  historyData = {
    packages: historyPackages,
    payments,
    sessions,
    hasMorePayments: false,
    hasMoreSessions: false
  }
}
```

**✅ Ventajas:**
- Simplicidad total
- Totales siempre correctos
- No requiere lógica de expansión

**❌ Desventajas:**
- **Performance**: Puede ser muy lento con clientes que tienen muchos registros
- **Escalabilidad**: No funciona bien a largo plazo
- **UX**: El usuario tiene que esperar más tiempo inicial
- **Carga innecesaria**: Se cargan datos que el usuario puede no necesitar

---

## 🏆 Recomendación: **Opción 1**

La **Opción 1** es la mejor solución porque:

1. ✅ **Precisión**: Los totales siempre son correctos desde el primer render
2. ✅ **Performance**: Las queries de agregación son muy eficientes
3. ✅ **UX**: El usuario ve datos correctos inmediatamente
4. ✅ **Escalabilidad**: Funciona bien con cualquier cantidad de datos
5. ✅ **Arquitectura**: Sigue el patrón de separación de responsabilidades del proyecto

### Pasos de implementación recomendados:

1. ✅ Crear `src/modules/clients/queries/get-client-totals.ts`
2. ✅ Modificar `page.tsx` para obtener totales
3. ✅ Actualizar interfaces en `client-detail-view.tsx`
4. ✅ Actualizar `client-history.tsx` para recibir y usar totals
5. ✅ Probar con un cliente que tenga muchos registros
6. ✅ Verificar que los totales sean correctos antes y después de expandir

---

## 📝 Notas adicionales

- La query de totales es muy ligera (solo agregaciones)
- Se puede optimizar aún más con índices en la DB si es necesario
- Los totales no cambian con el filtro de paquetes (muestran el total del cliente)
- Si se requiere que los totales cambien con el filtro, se puede agregar lógica adicional

---

## 🔗 Archivos afectados

- ✅ `src/modules/clients/queries/get-client-totals.ts` (nuevo)
- ✅ `src/app/(dashboard)/dashboard/cliente/[id]/page.tsx`
- ✅ `src/modules/clients/components/details/client-detail-view.tsx`
- ✅ `src/modules/clients/components/details/client-history.tsx`
