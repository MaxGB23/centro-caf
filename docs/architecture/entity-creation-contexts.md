# Contextos de Creación de Entidades

Este documento explica los diferentes contextos desde donde se pueden crear entidades (Packages, Sessions, Payments) y cómo se obtiene el ID del padre en cada caso.

---

## 📋 Resumen Rápido

| Entidad | Parent ID | Contexto 1 | Contexto 2 | Origen del Parent ID |
|---------|-----------|------------|------------|---------------------|
| **Package** | `clientId` | Client Summary | Client Detail (Tab Packages) | URL params → Query |
| **Session** | `packageId` | Client Summary | Packages Table (Row) | Query vs Row data |
| **Payment** | `packageId` | Client Summary | Packages Table (Row) | Query vs Row data |

---

## 🎯 Packages (Parent: Client)

### **Contexto 1: Client Summary**
**Ubicación:** `/dashboard/cliente/[id]` → Tab "Información" → Card "Resumen del paquete"

**Flujo:**
```
URL: /dashboard/cliente/abc-123
  ↓
params.id = "abc-123"
  ↓
getClientInfoData(id) → client = { id: "abc-123", ... }
  ↓
<ClientSummary client={client} />
  ↓
<CreatePackageDialog clientId={client.id} />
```

**Origen del `clientId`:** Query a la base de datos usando el ID de la URL

---

### **Contexto 2: Client Detail - Tab Packages**
**Ubicación:** `/dashboard/cliente/[id]?tab=packages` → Botón "Agregar paquete"

**Flujo:**
```
URL: /dashboard/cliente/abc-123?tab=packages
  ↓
params.id = "abc-123"
  ↓
getClientInfoData(id) → client = { id: "abc-123", ... }
  ↓
<ClientDetailView client={client} />
  ↓
<CreatePackageDialog clientId={client.id} />
```

**Origen del `clientId`:** Query a la base de datos usando el ID de la URL

**⚠️ Nota:** En ambos contextos, el `clientId` viene de la **misma query** (`getClientInfoData`), no de rows de tabla.

---

## 🎯 Sessions (Parent: Package)

### **Contexto 1: Client Summary**
**Ubicación:** `/dashboard/cliente/[id]` → Tab "Información" → Card "Resumen del paquete" → Botón "Sesión"

**Flujo:**
```
URL: /dashboard/cliente/abc-123
  ↓
getClientInfoData(id) → client = { 
  id: "abc-123",
  activePackage: { id: "pkg-456", ... }
}
  ↓
<ClientSummary client={client} />
  ↓
<CreateSessionDialog packageId={client.activePackage.id} />
```

**Origen del `packageId`:** Query a la base de datos (campo `activePackage` del cliente)

**Condición:** Solo disponible si `client.activePackage !== null`

---

### **Contexto 2: Packages Table (Row Actions)**
**Ubicación:** `/dashboard/cliente/[id]?tab=packages` → Tabla de paquetes → Menú de acciones → "Agregar sesión"

**Flujo:**
```
URL: /dashboard/cliente/abc-123?tab=packages
  ↓
getClientPackages(id) → packages = [
  { id: "pkg-456", type: "S10", ... },
  { id: "pkg-789", type: "S5", ... }
]
  ↓
<PackagesList packages={packages} />
  ↓
<PackageActions package={row.original} />  // row = { id: "pkg-456", ... }
  ↓
<CreateSessionDialog packageId={package.id} />
```

**Origen del `packageId`:** **Datos de la fila de la tabla** (`row.original.id`)

**⚠️ Diferencia clave:** En este contexto, el `packageId` viene **directamente de los datos de la fila**, no de una query adicional.

---

## 🎯 Payments (Parent: Package)

### **Contexto 1: Client Summary**
**Ubicación:** `/dashboard/cliente/[id]` → Tab "Información" → Card "Resumen del paquete" → Botón "Pago"

**Flujo:**
```
URL: /dashboard/cliente/abc-123
  ↓
getClientInfoData(id) → client = { 
  id: "abc-123",
  activePackage: { id: "pkg-456", ... }
}
  ↓
<ClientSummary client={client} />
  ↓
<CreatePaymentDialog packageId={client.activePackage.id} />
```

**Origen del `packageId`:** Query a la base de datos (campo `activePackage` del cliente)

**Condición:** Solo disponible si `client.activePackage !== null`

---

### **Contexto 2: Packages Table (Row Actions)**
**Ubicación:** `/dashboard/cliente/[id]?tab=packages` → Tabla de paquetes → Menú de acciones → "Agregar pago"

**Flujo:**
```
URL: /dashboard/cliente/abc-123?tab=packages
  ↓
getClientPackages(id) → packages = [
  { id: "pkg-456", type: "S10", ... },
  { id: "pkg-789", type: "S5", ... }
]
  ↓
<PackagesList packages={packages} />
  ↓
<PackageActions package={row.original} />  // row = { id: "pkg-456", ... }
  ↓
<CreatePaymentDialog packageId={package.id} />
```

**Origen del `packageId`:** **Datos de la fila de la tabla** (`row.original.id`)

**⚠️ Diferencia clave:** En este contexto, el `packageId` viene **directamente de los datos de la fila**, no de una query adicional.

---

## 🔍 Diferencias Importantes

### **Packages vs Sessions/Payments**

| Aspecto | Packages | Sessions/Payments |
|---------|----------|-------------------|
| **Parent Entity** | Client | Package |
| **Contextos de creación** | 2 (ambos desde página del cliente) | 2 (summary + tabla de paquetes) |
| **Origen del Parent ID** | Siempre de query (`getClientInfoData`) | Query (summary) **o** Row data (tabla) |
| **Disponibilidad** | Siempre disponible | Condicional (`activePackage !== null` en summary) |

---

## 💡 Implicaciones Arquitectónicas

### **¿Por qué algunos tienen ID desde rows?**

**Sessions y Payments** se pueden crear desde **filas de la tabla de paquetes**:
- Cada fila representa un paquete diferente
- El usuario puede agregar sesiones/pagos a **cualquier paquete** (no solo el activo)
- El `packageId` está **disponible directamente en los datos de la fila**

**Packages** solo se crean desde **el contexto del cliente**:
- No hay tabla de clientes con rows donde crear paquetes
- Siempre se crea para el cliente cuya página estás viendo
- El `clientId` viene del **contexto de la página** (URL → query)

---

## 🎯 Patrón de Diseño

### **Regla General:**
> El Parent ID viene de **row data** cuando se crea desde una **tabla con acciones por fila**.
> 
> El Parent ID viene de **query/contexto** cuando se crea desde un **botón global** o **summary card**.

### **Ejemplos:**

**Desde Row (Tabla):**
```typescript
// En packages-actions.tsx
<CreateSessionDialog 
  packageId={package.id}  // ← Viene de row.original
/>
```

**Desde Contexto (Summary/Global):**
```typescript
// En client-summary.tsx
<CreatePackageDialog 
  clientId={client.id}  // ← Viene de query (getClientInfoData)
/>

<CreateSessionDialog 
  packageId={client.activePackage.id}  // ← Viene de query (getClientInfoData)
/>
```

---

## 📝 Resumen para Desarrolladores

1. **Packages** siempre usa `clientId` del contexto de la página (query)
2. **Sessions/Payments** pueden usar `packageId` de:
   - **Query** cuando se crea desde Client Summary (`activePackage`)
   - **Row data** cuando se crea desde la tabla de paquetes
3. El origen del ID **no afecta la seguridad** porque:
   - En **update/delete**, el ID se obtiene de la DB (source of truth)
   - En **create**, el ID se valida en el backend antes de crear la relación

---

**Última actualización:** 2026-02-03  
**Autor:** Equipo de desarrollo
