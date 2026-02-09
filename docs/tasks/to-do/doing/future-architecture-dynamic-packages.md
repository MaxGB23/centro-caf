# 🏗️ Arquitectura Futura: Paquetes Dinámicos

Este documento detalla el plan actualizado (Febrero 2026) para migrar de la configuración de paquetes estática (`src/shared/constants/packages.ts`) a una configuración dinámica basada en base de datos.

## 🎯 Objetivo

Permitir a los administradores crear, editar y archivar tipos de paquetes desde el panel de control, sin necesidad de modificar el código ni hacer nuevos deploys.

## 📋 Estructura de Datos (Schema)

Se creará un nuevo modelo en `prisma/schema.prisma` para almacenar las definiciones.

```prisma
model PackageDefinition {
  id          String   @id // Código del paquete (ej: "S1", "P_OFERTA_2024")
  name        String   // Nombre visible (ej: "1 sesión", "Paquete Verano")
  sessions    Int      // Número de sesiones incluidas (Límite para cupo)
  price       Float    // Precio actual
  status      String   @default("Activo") // "Activo" | "Inactivo"
  
  description String?  // Opcional: Descripción para mostrar en el select
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  // No necesitamos relación directa con ClientPackage, se mantiene por el string del ID.

  @@map("package_definitions")
}
```

> **Nota:** El campo `id` **debe ser editable** al crear (ej: el admin escribe "S12"). Esto mantiene la semántica del código. A futuro, `ClientPackage.packageType` migrará de Enum a String para aceptar estos nuevos códigos dinámicos.

## 🛠️ Implementación Técnica

### 1. Capa de Datos (Server Actions)

Las acciones de mutación (UD) deben seguir estrictamente el patrón `ActionResult` implementado en el proyecto.

**Ejemplo de Action (Create):** `src/modules/package-definitions/actions/create-package-def.ts`

```typescript
"use server"

import { revalidateTag } from "next/cache"
import { ActionResult } from "@/types"
import { handleActionError } from "@/core/errors/handle-action-error"
import { PackageDefinitionSchema } from "../schemas" // Zod Schema

export async function createPackageDef(input: unknown): Promise<ActionResult<void>> {
  try {
    const data = PackageDefinitionSchema.parse(input)
    
    // ... lógica de prisma ...
    await prisma.packageDefinition.create({ ... })

    revalidateTag("package-definitions")
    return { success: true, data: undefined }
  } catch (error) {
    return handleActionError(error)
  }
}
```

### 2. Refactorización de Utilidades y Queries

Actualmente, muchas funciones (`getDashboardClientsBase`, `getClientPackages`) dependen de `getPackageSessionsTotal` que lee una constante.

**Estrategia de Migración:**

1.  **Eliminar dependencia de Constantes:** `getPackageSessionsTotal` deberá ser deprecarse o refactorizarse para leer de caché.
2.  **Inyección de Dependencias (Preferida):** Los queries principales deben hacer un *fetch paralelo* de las definiciones y pasar el límite (`sessions`) como dato a los componentes o utilidades, en lugar de importar la constante.

**Ejemplo Refactor Query en `get-client-packages.ts`:**

```typescript
// 1. Fetch de definiciones (cacheado)
const definitions = await getCachedPackageDefinitions();
const limitsMap = new Map(definitions.map(d => [d.id, d.sessions]));

// 2. Mapeo
return packages.map(pkg => {
  const limit = limitsMap.get(pkg.packageType) || 0;
  
  // IMPORTANTE: Aquí inyectamos el límite dinámico
  return {
    ...
    sessionsTotal: limit, // Reemplaza getPackageSessionsTotal(pkg.packageType)
    sessionsUsed: calculateUsedSlots(pkg.sessions), // Mantiene la lógica de Asistida + Pendiente
  };
});
```

### 3. Validación de Cupo (Crucial)

Recientemente implementamos la validación `sessionsUsed >= sessionsTotal` en el frontend (`packages-actions.tsx`).

*   **sessionsUsed:** Asistida + Pendiente (calculado en backend/utils)
*   **sessionsTotal:** Límite del paquete (debe venir de `PackageDefinition.sessions`)

Al hacer los paquetes dinámicos, es vital que `sessionsTotal` se pueble correctamente desde la definición dinámica en DB para que la validación de cupo en UI siga funcionando sin cambios.

## 🛡️ Estrategia de Inmutabilidad Semántica

Siguiendo la lógica de negocio donde el código del paquete describe su contenido:

### Regla de Oro: Inmutabilidad de Sesiones
La cantidad de sesiones de un paquete debe considerarse una propiedad **inmutable** ligada a su código (ID).

*   Un paquete `S10` **siempre** tendrá 10 sesiones.
*   Si se requiere un paquete de 12 sesiones, se crea un nuevo tipo (ej: `S12`) y se archiva el `S10`.

### Implementación en el Admin de Paquetes
*   **Crear:** Admin define ID (`S10`), Nombre, Precio, Sesiones.
*   **Editar:** Permitir editar Precio, Nombre, Estatus.
*   **Bloquear:** Cantidad de Sesiones y Código (ID) no se deben editar una vez creados para evitar inconsistencias en paquetes ya vendidos.
*   **Eliminar:** Solo permitir "Soft Delete" (Estado = Inactivo).

## ⚡ Performance y Caché

Usar `unstable_cache` para la lista de definiciones es obligatorio para evitar latencia en dashboards.

```typescript
// src/modules/package-definitions/queries/get-cached-definitions.ts
export const getCachedPackageDefinitions = unstable_cache(
  async () => {
    // Fallback inicial a constantes si DB está vacía (durante migración)
    // Luego leer DB
    return await prisma.packageDefinition.findMany()
  },
  ["package-definitions-list"], 
  { tags: ["package-definitions"] }
)
```

## 🎨 Consideraciones de UX/UI

### Selectores con Paquetes Inactivos
En `EditPackageDialog`, el selector debe ser capaz de mostrar la opción del paquete actual del cliente, **incluso si esa definición ya está Inactiva** en la DB.

### Precios
No usar `useEffect` para sobreescribir precios al cargar el diálogo de edición. Solo actualizar el precio base cuando el usuario **cambia explícitamente** el tipo de paquete.

---

## ✅ Checklist Prevuelo (To-Do Inmediato)

1.  [ ] **Schema DB:** Crear migración con `PackageDefinition`.
2.  **Seed Inicial:** Crear script para poblar la DB con los datos actuales de `PACKAGE_CONFIG`.
3.  **Module Setup:** Crear estructura de carpetas `src/modules/package-definitions`.
4.  **Refactor Utils:** Modificar `getPackageSessionsTotal` y crear `getCachedPackageDefinitions`.
5.  **Actualizar Queries:** Modificar getters principales (`getClientPackages`, `getDashboardClientsBase`) para usar la caché dinámica.
6.  **Admin UI:** Implementar tabla y diálogos CRUD (Create, Edit, Archive).
7.  **Testing:** Verificar que la validación de "Límite alcanzado" (cupo) funcione correctamente con paquetes creados dinámicamente.