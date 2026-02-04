# 🏗️ Arquitectura Futura: Paquetes Dinámicos

Este documento detalla el plan para migrar de la configuración de paquetes estática (`src/shared/constants/packages.ts`) a una configuración dinámica basada en base de datos.

## 🎯 Objetivo

Permitir a los administradores crear, editar y archivar tipos de paquetes desde el panel de control, sin necesidad de modificar el código ni hacer nuevos deploys.

## 📋 Estructura de Datos (Schema)

Se creará un nuevo modelo en `prisma/schema.prisma` para almacenar las definiciones.

```prisma
model PackageDefinition {
  id          String   @id // Código del paquete (ej: "S1", "P_OFERTA_2024")
  name        String   // Nombre visible (ej: "1 sesión", "Paquete Verano")
  sessions    Int      // Número de sesiones incluidas
  price       Float    // Precio actual
  status      String   @default("Activo") // "Activo" | "Inactivo"
  
  description String?  // Opcional: Descripción para mostrar en el select
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("package_definitions")
}
```

> **Nota:** El campo `id` **debe ser editable** en el formulario de creación (ej: el admin escribe "S12" manualmente). Esto permite mantener la semántica del código. A futuro, migraremos el campo `PackageType` en `ClientPackage` de `Enum` a `String` para que acepte cualquier código nuevo sin modificar el esquema db.

## 🛠️ Implementación Técnica

### 1. Capa de Datos (Server Actions)

Crearemos acciones para gestionar las definiciones CRUD.

**Archivo:** `src/modules/package-definitions/actions/get-package-definitions.ts`

```typescript
"use server"
import prisma from "@/core/db/prisma"
import { PACKAGE_CONFIG } from "@/shared/constants/packages"

export async function getPackageDefinitions() {
  // 1. Intentar obtener de DB
  // const dbPackages = await prisma.packageDefinition.findMany({
  //   where: { status: "Activo" },
  //   orderBy: { sessions: 'asc' }
  // })

  // 2. Si hay datos, devolverlos
  // if (dbPackages.length > 0) return dbPackages

  // 3. Fallback: Devolver configuración estática (MOCK actual) durante la transición
  // convertimos el objeto CONFIG a array
  return Object.entries(PACKAGE_CONFIG).map(([id, config]) => ({
    id,
    name: config.label,
    sessions: config.sessions,
    price: config.cost,
    status: "Activo"
  }))
}
```

### 2. Migración del Select en Formularios

Actualmente los componentes `CreatePackageDialog` usan importaciones estáticas. El cambio será:

**Antes:**
```tsx
import { packageNames } from "@/shared/constants/packages"
// ...
<SelectContent>
  {Object.entries(packageNames).map(...)}
</SelectContent>
```

**Después (Futuro):**
```tsx
// Usar un hook o fetch en server component para obtener opciones
const packages = await getPackageDefinitions()
// ...
<SelectContent>
  {packages.map(pkg => (
    <SelectItem key={pkg.id} value={pkg.id}>
      {pkg.name} - {formatCurrency(pkg.price)}
    </SelectItem>
  ))}
</SelectContent>
```

### 3. Ejemplo de Refactor en Query Real (Dashboard)

Aquí se muestra cómo cambiará `src/modules/clients/queries/get-dashboard-clients-base.ts` para usar datos dinámicos.

**🔴 ANTES (Estático):**
```typescript
import { getPackageSessionsTotal } from "@/shared/utils/package-utils"; // Importa constante

// ... dentro del map de clientes
sesiones: activePackage
  ? `${activePackage._count.sessions} / ${getPackageSessionsTotal(activePackage.packageType)}`
  : "0 / 0",
```

**🟢 DESPUÉS (Dinámico):**
```typescript
export const getDashboardClientsBase = async (options = {}) => {
  // 1. QUERY PARALELA: Traemos clientes Y definiciones
  const [totalCount, clients, packageDefinitions] = await Promise.all([
    prisma.client.count({ where }),
    prisma.client.findMany({ /* ... */ }),
    prisma.packageDefinition.findMany() // 👈 Fetch de definiciones
  ]);

  // 2. CREAR MAPA DE BÚSQUEDA
  const sessionLimitsMap = new Map(
    packageDefinitions.map(def => [def.id, def.sessions])
  );

  const mappedClients = clients.map((client) => {
    const activePackage = selectActivePackage(client.packages);
    
    // 3. LOOKUP DINÁMICO
    const packageLimit = activePackage 
      ? sessionLimitsMap.get(activePackage.packageType) || 0 
      : 0;

    return {
      // ...
      sesiones: activePackage
        ? `${activePackage._count.sessions} / ${packageLimit}`
        : "0 / 0",
    };
  });

  return { data: mappedClients, ... };
};
```

## 📊 Integración con UI Existente

Ya existe una estructura maquetada para la gestión:

- **Página:** `src/app/(dashboard)/dashboard/(administracion)/administracion/paquetes/page.tsx`
- **Tabla:** `src/modules/package-definitions/components/tables/packages-def-table.tsx`
- **Columnas:** `src/modules/package-definitions/components/tables/packages-def-columns.tsx`


Estas estructuras ya esperan el formato `PackageDef` SIGUIENDO ESTRUCTURA DE OTRO MÓDULO ADMIN COMO USERS:

```typescript
export type PackageDef = {
  id: string
  name: string
  sessions: number
  price: number
  status: "Activo" | "Inactivo"
}
```

### Pasos para "Activar" la feature:

1.  Crear migración de Prisma con el modelo `PackageDefinition`.
2.  Crear **Seed** inicial para poblar la DB con los datos de `PACKAGE_CONFIG`.
3.  Reemplazar el mock `mockPackages` en `page.tsx` por la llamada real `await prisma.packageDefinition.findMany()`.
4.  Conectar los diálogos de `Update` y `Delete` a las Server Actions reales.

## 🛡️ Estrategia de Inmutabilidad Semántica

Siguiendo la lógica de negocio donde el código del paquete describe su contenido (ej: `S10` implica intrínsecamente 10 sesiones), **NO es necesario agregar columnas extra** a `ClientPackage` para guardar snapshots de sesiones.

### Regla de Oro: Inmutabilidad de Sesiones
La cantidad de sesiones de un paquete debe considerarse una propiedad **inmutable** ligada a su código (ID).

- Un paquete `S10` **siempre** tendrá 10 sesiones.
- Si en el futuro deseas ofrecer un paquete de 12 sesiones, **NO** editas el `S10`. En su lugar, creas un nuevo tipo de paquete (ej: `S12`) y, si es necesario, archivas el `S10`.

### Beneficios
1. **Schema Limpio:** No ensuciamos la base de datos con datos redundantes (`sessionsTotal`).
2. **Consistencia Lógica:** Mantenemos la relación semántica: ID `S{N}` = `N` sesiones.
3. **Simplicidad:** Los cálculos siguen dependiendo de la definición del paquete, que ahora sabemos que es estable.

### Implementación en el Admin de Paquetes
Cuando implementes el formulario de edición de paquetes en la DB:
- Permitir editar: Precio, Nombre, Estatus.
- **Bloquear/Advertir** al editar: Cantidad de Sesiones y Código (ID). Son inmutables.
- **¿Eliminar Paquetes?**
  - 🚫 **Nunca eliminar (Hard Delete)** si el paquete ya ha sido vendido a algún cliente. Rompería el historial.
  - ✅ **Usar "Soft Delete" (Archivar):** Cambiar estado a `Inactivo` para que no salga en nuevas ventas.
  - ⚠️ **Excepción:** Solo permitir eliminar si el contador de uso es 0.


## ⚡ Performance y Caché

El impacto en base de datos es **mínimo** (lectura de ~20 filas). Sin embargo, para no consumir recursos del "Free Tier" innecesariamente, implementaremos **Next.js Data Cache**.

### Implementación con `unstable_cache`

Evita consultar la DB en cada render del Dashboard.

```typescript
// src/modules/package-definitions/queries/get-cached-definitions.ts
import { unstable_cache } from "next/cache"
import prisma from "@/core/db/prisma"

export const getCachedPackageDefinitions = unstable_cache(
  async () => {
    return await prisma.packageDefinition.findMany()
  },
  ["package-definitions-list"], 
  { tags: ["package-definitions"] }
)
```

### Invalidación (Revalidation)
En las Server Actions de `create`, `update` o `delete`, invalidamos la caché para que se refresque al instante:

```typescript
import { revalidateTag } from "next/cache"

export async function createPackageDef(...) {
  // ... create logic ...
  revalidateTag("package-definitions") 
}
```

## 🎨 Consideraciones de UX/UI

### Selectores con Paquetes Inactivos
Al momento de editar un paquete existente (`EditPackageDialog`):
- El `Select` debe ser capaz de mostrar la opción actual del paquete, **incluso si esa definición ya está Inactiva**.
- Estrategia: Cargar `Activos + Actual` o simplemente cargar `Todos` en el formulario de edición (pero solo `Activos` en el de creación).

### Sobreescritura de Precios
En `EditPackageDialog`, **nunca usar useEffect** para actualizar precios automáticamente al cargar el formulario.
- **Mala UX:** Abrir el dialog y que se resetee el precio personalizado al default del catálogo.
- **Buena UX:** Solo actualizar el precio cuando el usuario **cambia explícitamente** el tipo de paquete en el selector (`onValueChange`), no al montar el componente.