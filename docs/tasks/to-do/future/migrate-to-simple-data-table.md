# 🔄 Migración a SimpleDataTable

## Objetivo
Refactorizar las tablas estáticas que actualmente usan rendering manual con `flexRender` para que utilicen el nuevo componente compartido `SimpleDataTable`, reduciendo código duplicado y mejorando la consistencia.

---

## 📋 Tareas

### 1. Crear el Componente Base
- [ ] **Crear `SimpleDataTable`**
  - **Ubicación**: `src/shared/components/data-table/simple-data-table.tsx`
  - **Props requeridas**:
    - `data: TData[]`
    - `columns: ColumnDef<TData, TValue>[]`
    - `emptyMessage?: string` (default: "No hay resultados.")
    - `showBorder?: boolean` (default: `true`)
    - `className?: string`
  - **Funcionalidad**:
    - Usar `useReactTable` con solo `getCoreRowModel()`.
    - Renderizar con `flexRender` (header + body).
    - Manejar empty state automáticamente.
    - Aplicar borde condicional según `showBorder`.

---

### 2. Migrar `package-definitions` (Prioridad Alta)
**Razón**: Ya usa TanStack Table, migración más directa.

- [ ] **Refactorizar `packages-def-table.tsx`**
  - Reemplazar el rendering manual por `<SimpleDataTable>`.
  - Usar `showBorder={true}` (standalone, no está en Card).
  - Mantener el toolbar inline (título + botón "Nuevo Paquete").
  - **Archivos afectados**:
    - `src/modules/package-definitions/components/tables/packages-def-table.tsx`
    - `src/modules/package-definitions/components/tables/packages-def-columns.tsx` (sin cambios)

**Antes (~108 líneas):**
```tsx
<Table>
  <TableHeader>
    {table.getHeaderGroups().map(...)}
  </TableHeader>
  <TableBody>
    {table.getRowModel().rows.map(...)}
  </TableBody>
</Table>
```

**Después (~5 líneas):**
```tsx
<SimpleDataTable 
  data={data} 
  columns={columns}
  emptyMessage="No hay paquetes definidos."
/>
```

- [ ] **Implementar Sorting por Precio** (Opcional, Post-Migración)
  - **Objetivo**: Permitir al usuario ordenar paquetes por precio (menor a mayor / mayor a menor).
  - **Implementación**:
    1. **Habilitar Sorting en `SimpleDataTable`**:
       ```tsx
       // En simple-data-table.tsx
       import { getSortedRowModel } from "@tanstack/react-table";
       
       const table = useReactTable({
         data,
         columns,
         getCoreRowModel: getCoreRowModel(),
         getSortedRowModel: getSortedRowModel(), // 🆕 Agregar
       });
       ```
    
    2. **Agregar Sorting al Header de "Precio"**:
       ```tsx
       // En packages-def-columns.tsx
       import { ArrowUpDown } from "lucide-react";
       
       {
         accessorKey: "price",
         header: ({ column }) => (
           <Button
             variant="ghost"
             onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
           >
             Costo
             <ArrowUpDown className="ml-2 h-4 w-4" />
           </Button>
         ),
         cell: ({ row }) => {
           const amount = parseFloat(row.getValue("price"));
           return <div className="font-medium">{formatCurrency(amount)}</div>;
         },
       }
       ```
    
    3. **Orden Inicial desde Backend**:
       - **Recomendación**: Traer datos ordenados por `price ASC` (menor a mayor) por defecto.
       - **Razón**: Muestra primero los paquetes más accesibles, incentivando ventas.
       - **Implementación en Query**:
         ```tsx
         // En get-package-definitions.ts (o donde hagas el fetch)
         const packageDefs = await prisma.packageDefinition.findMany({
           orderBy: { price: 'asc' }, // 🆕 Orden por defecto
         });
         ```
    
    4. **Sorting Client-Side**:
       - El usuario puede cambiar el orden haciendo clic en el header "Costo".
       - TanStack Table maneja el sorting automáticamente (no requiere cambios en backend).
  
  - **Beneficio**: Mejora UX permitiendo comparación rápida de precios.
  - **Esfuerzo**: ~15 minutos (si `SimpleDataTable` ya soporta sorting).

---

### 3. Migrar `payments-list` (Prioridad Media)
**Contexto**: Tabla dentro de `<Card>`, requiere `showBorder={false}`.

- [ ] **Crear archivo de columnas**
  - **Ubicación**: `src/modules/payments/components/tables/payments-columns.tsx`
  - **Columnas a definir**:
    - `date` (con icono Calendar)
    - `amount` (con formato de moneda, color verde)
    - `method`
    - `packageType` (traducido con `packageNames`)
    - `notes` (con fallback "—")
    - `actions` (DropdownMenu con Edit/Delete)

- [ ] **Refactorizar `payments-list.tsx`**
  - Importar `SimpleDataTable` y `columns`.
  - Reemplazar `<Table>...</Table>` por `<SimpleDataTable>`.
  - Usar `showBorder={false}` (está dentro de Card).
  - Mantener lógica de dialogs y estado local.
  - **Reducción estimada**: ~70 líneas → ~15 líneas.

---

### 4. Migrar `sessions-list` (Prioridad Media)
**Contexto**: Tabla dentro de `<Card>`, requiere `showBorder={false}`.

- [ ] **Crear archivo de columnas**
  - **Ubicación**: `src/modules/sessions/components/tables/sessions-columns.tsx`
  - **Columnas a definir**:
    - `sessionNumber` (formato "Sesión #X")
    - `date` (con icono Calendar)
    - `time` (hora formateada)
    - `packageType` (traducido)
    - `status` (Badges condicionales: Asistida/Pendiente/Cancelada)
    - `actions` (DropdownMenu con Edit/Delete)

- [ ] **Refactorizar `sessions-list.tsx`**
  - Importar `SimpleDataTable` y `columns`.
  - Reemplazar `<Table>...</Table>` por `<SimpleDataTable>`.
  - Usar `showBorder={false}`.
  - Mantener botón "Mostrar todo el historial" fuera de la tabla.
  - **Reducción estimada**: ~90 líneas → ~20 líneas.

---

### 5. Migrar `packages-list` (Prioridad Baja)
**Contexto**: Tabla standalone (con borde), pero con lógica compleja de badges.

- [ ] **Crear archivo de columnas**
  - **Ubicación**: `src/modules/packages/components/tables/packages-columns.tsx`
  - **Columnas a definir**:
    - `type` (traducido con `packageNames`)
    - `cost` (formato moneda)
    - `paid` (formato moneda, color verde)
    - `debt` (condicional: "Pagado" o monto en rojo)
    - `sessions` (formato "X / Y")
    - `startDate` (formateado)
    - `status` (doble Badge: Estado del Paquete + Estado de Pago)
    - `actions` (DropdownMenu complejo con 4 opciones)

- [ ] **Refactorizar `packages-list.tsx`**
  - Importar `SimpleDataTable` y `columns`.
  - Reemplazar `<Table>...</Table>` por `<SimpleDataTable>`.
  - Usar `showBorder={true}` (standalone).
  - Mantener lógica de dialogs (4 dialogs diferentes).
  - **Reducción estimada**: ~150 líneas → ~30 líneas.

---

## 🎯 Orden de Ejecución Recomendado

1. **Crear `SimpleDataTable`** (Fundación)
2. **Migrar `package-definitions`** (Validar componente base)
3. **Migrar `payments-list`** (Validar `showBorder={false}`)
4. **Migrar `sessions-list`** (Reforzar patrón)
5. **Migrar `packages-list`** (Caso más complejo)

---

## ✅ Criterios de Éxito

- [ ] Todas las tablas usan `SimpleDataTable`.
- [ ] No hay código duplicado de `flexRender`.
- [ ] Los bordes se aplican correctamente (standalone vs Card).
- [ ] Los empty states son consistentes.
- [ ] La funcionalidad existente (dialogs, acciones) sigue funcionando.
- [ ] El build pasa sin errores de TypeScript.

---

## 📚 Referencias

- **Documentación**: `docs/architecture/data-table-structure.md` (Secciones 6, 8, 9)
- **Patrón de Referencia**: `src/modules/users/components/tables/users-table.tsx` (Simple)
- **API de TanStack**: [React Table v8 Docs](https://tanstack.com/table/v8/docs/guide/introduction)
