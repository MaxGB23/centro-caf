# 📦 Migración de Estrategia de Validación: Módulo Packages

Este documento detalla el plan para migrar el módulo de **Packages** (Paquetes) a la estrategia de "Backend Inference" para la gestión de identificadores, eliminando la dependencia de `clientId` en el frontend para operaciones de **Update** y **Delete**.

---

## 🧐 Análisis: ¿Es buena idea?

**Sí, es altamente recomendado.**

Actualmente, para editar o eliminar un paquete, necesitamos pasar el `clientId` desde la página principal hasta el último componente del diálogo. Esto genera "prop drilling" innecesario y acopla la UI (el diálogo) con el contexto de la página (el ID del cliente).

### Ventajas Específicas para Packages
1.  **Limpieza de Código:** Eliminaremos la necesidad de inyectar `clientId` en `getColumns` dentro de `packages-columns.tsx`. Las columnas podrán ser una constante estática, simplificando `packages-list.tsx`.
2.  **Seguridad:** Evitaremos que un usuario malintencionado pueda enviar un `clientId` incorrecto al editar un paquete. La base de datos será la única autoridad sobre a quién pertenece el paquete.
3.  **Consistencia:** Alineará el módulo de Paquetes con el de Pagos, estandarizando cómo se manejan las acciones en toda la aplicación.

---

## 🛠️ Plan de Implementación

### 1. Refactorizar Server Actions
El objetivo es que las acciones `updatePackage` y `deletePackage` ya no requieran `clientId` como argumento, sino que lo obtengan de la base de datos antes de realizar la operación.

#### A. `delete-package.ts`
**Antes:**
```typescript
export async function deletePackage({ packageId, clientId }: { packageId: string; clientId: string }) {
  // ... usa clientId para revalidatePath
}
```

**Después:**
```typescript
export async function deletePackage({ packageId }: { packageId: string }) {
  // 1. Buscar el paquete y sus relaciones
  const pkg = await prisma.package.findUnique({
    where: { id: packageId },
    select: { clientId: true } // Sólo necesitamos el clientId
  });

  if (!pkg) return { success: false, error: "Paquete no encontrado" };

  // 2. Ejecutar la eliminación
  await prisma.package.delete({ where: { id: packageId } });

  // 3. Revalidar usando el dato seguro de la DB
  revalidatePath(`/dashboard/clients/${pkg.clientId}`);
  
  return { success: true };
}
```

#### B. `update-package.ts`
Aplicar la misma lógica: buscar el paquete por `id` primero para obtener el `clientId` real, validar reglas de negocio, actualizar y revalidar.

---

### 2. Refactorizar Componentes de UI

#### A. Schemas Zod (`schemas.ts`)
Si los schemas de Zod actuales incluyen `clientId` (aunque sea opcional o hidden), eliminarlo. El formulario de edición solo debe validar los datos editables del paquete (tipo, precio, etc.).

#### B. Diálogos (`edit-package-dialog.tsx`, `delete-package-dialog.tsx`)
1.  Eliminar la prop `clientId` de la interfaz del componente.
2.  Eliminar `clientId` de la llamada al Server Action.

#### C. Tablas (`packages-columns.tsx`, `packages-list.tsx`)
1.  En `packages-columns.tsx`:
    *   Cambiar `export const getColumns = (clientId: string) => [...]` a `export const columns: ColumnDef<Package>[] = [...]`.
    *   Eliminar el paso de `clientId` a los diálogos `<EditPackageDialog />` y `<DeletePackageDialog />`.
2.  En `packages-list.tsx`:
    *   Eliminar `useMemo` para las columnas. Usar la constante `columns` importada directamente.
    *   Eliminar la prop `clientId` que se pasaba a los componentes hijos (aunque `PackagesList` aún la necesite para `CreateSessionDialog` o `CreatePaymentDialog` si estos aún no se han migrado).

---

## ⚠️ Consideraciones Especiales

### Acciones "Hijas" (Create Payment / Create Session)
Los diálogos de **Crear** (ej: `CreatePaymentDialog` invocado desde la tabla de paquetes) **SÍ** necesitan contexto.
*   **Caso A:** Si creamos un pago *desde* un paquete, el `parentId` es el `packageId`.
*   El backend buscará ese `packageId` y deducirá el `clientId` asociado.
*   Por tanto, estos diálogos **también** deberían poder independizarse del `clientId` explícito si el backend hace su trabajo correctamente (buscando el padre).

**Conclusión:** La migración completa limpiará casi todo el paso de `clientId` en las tablas, dejándolo solo necesario para la creación de *nuevos paquetes* (donde el `clientId` es el padre directo).



Situación Actual
Tienes dos puntos de entrada para crear pagos:

Desde Client Summary (client-summary.tsx):
Usa el paquete activo del cliente: packageId={client.activePackage?.id || null}
El contexto es: "Estoy viendo al Cliente X, quiero agregar un pago a su paquete activo"
Desde la Tabla de Paquetes (
packages-columns.tsx
):
Usa el paquete de la fila seleccionada: packageId={pkg.id}
El contexto es: "Estoy viendo la lista de paquetes del Cliente X, quiero agregar un pago al Paquete Y específico"