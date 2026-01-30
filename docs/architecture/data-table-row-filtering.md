# 🗂️ Agrupación (Group By) en Data Table

El componente Data Table de **shadcn/ui** no implementa lógica de agrupación por sí mismo. Toda la funcionalidad de `group by` proviene de `@tanstack/react-table`. shadcn/ui solo se encarga del renderizado y los estilos.

## 1. Habilitar agrupación en la tabla

Para que la agrupación funcione, debes habilitar el `grouped row model` al crear la instancia de la tabla:

```tsx
import { getGroupedRowModel } from "@tanstack/react-table"

const table = useReactTable({
  data,
  columns,
  getCoreRowModel: getCoreRowModel(),
  getGroupedRowModel: getGroupedRowModel(),
})
```

> [!IMPORTANT]  
> Sin `getGroupedRowModel`, el toggle de agrupación no tendrá efecto.

---

## 2. Implementar el toggle en el header de la columna

La lógica de toggle para `group by` se implementa en la definición de columnas, usando la API de TanStack:

```tsx
{
  accessorKey: "email",
  header: ({ column }) => (
    <button onClick={column.getToggleGroupingHandler()}>
      Email
    </button>
  ),
}
```

### Funciones provistas por TanStack:

- `column.getIsGrouped()`: Permite saber si la columna está agrupada actualmente.
- `column.toggleGrouping()`: Activa o desactiva la agrupación.
- `column.getToggleGroupingHandler()`: Handler listo para usar en eventos `onClick`.

---

## 3. Responsabilidad de cada librería

- **shadcn/ui**: Provee la estructura visual y los componentes básicos de la tabla.
- **@tanstack/react-table**: Maneja el estado, la lógica de agrupación, sorting, filtering, etc.
- **Código del Proyecto**: Decide qué columnas pueden agruparse y cuándo activar la funcionalidad.

## Recomendación

Implementa la agrupación de forma explícita en el **header** (usando un botón, ícono o menú contextual) para que el comportamiento sea claro para el usuario, siguiendo siempre la API oficial de **TanStack Table**.