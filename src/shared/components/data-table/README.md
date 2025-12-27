# DataTable Component

Este componente ha sido refactorizado siguiendo los principios de atomización y separación de responsabilidades.

## Estructura

```
data-table/
├── index.tsx                          # Punto de entrada, re-exporta DataTable y tipos
├── data-table.tsx                     # Componente principal (143 líneas)
├── types.ts                           # Schemas Zod y tipos TypeScript
├── constants.ts                       # Constantes (packageMap, PAGE_SIZES)
├── columns.tsx                        # Definiciones de columnas de la tabla
└── components/
    ├── client-actions.tsx             # Dropdown de acciones y diálogo de eliminación
    ├── column-visibility-dropdown.tsx # Dropdown para mostrar/ocultar columnas
    ├── create-client-dialog.tsx       # Diálogo y formulario para crear cliente
    ├── drag-handle.tsx                # Handle para drag-and-drop de filas
    ├── draggable-row.tsx              # Componente de fila con drag-and-drop
    ├── pagination-controls.tsx        # Controles de paginación
    ├── search-filter.tsx              # Búsqueda y filtros de estatus
    ├── table-content.tsx              # Contenido de la tabla con DnD context
    └── table-toolbar.tsx              # Barra de herramientas (combina search, filters, actions)
```

## Reducción de Complejidad

- **Archivo original**: 978 líneas
- **Archivo principal refactorizado**: 143 líneas
- **Reducción**: ~85%

## Responsabilidades por Archivo

### Tipos y Constantes
- **types.ts**: Define schemas de validación y tipos TypeScript
- **constants.ts**: Mapeos y constantes reutilizables

### Componentes de UI
- **drag-handle.tsx**: Renderiza el handle de drag-and-drop
- **client-actions.tsx**: Maneja acciones sobre un cliente (eliminar)
- **draggable-row.tsx**: Renderiza una fila con capacidad de drag-and-drop

### Componentes de Formulario
- **create-client-dialog.tsx**: Diálogo completo con formulario y validación

### Componentes de Control
- **search-filter.tsx**: Búsqueda por nombre y filtro por estatus
- **column-visibility-dropdown.tsx**: Control de visibilidad de columnas
- **pagination-controls.tsx**: Navegación entre páginas y tamaño de página

### Componentes Compuestos
- **table-toolbar.tsx**: Combina search, filters y botón de crear
- **table-content.tsx**: Renderiza la tabla con contexto de DnD

### Definiciones
- **columns.tsx**: Define todas las columnas de la tabla

### Orquestación
- **data-table.tsx**: Componente principal que orquesta todos los subcomponentes

## Uso

```tsx
import { DataTable } from "@/shared/components/data-table"

// El componente se usa exactamente igual que antes
<DataTable data={clients} />
```

## Beneficios del Refactor

1. **Mantenibilidad**: Cada archivo tiene una responsabilidad clara
2. **Reutilización**: Componentes como `SearchFilter` pueden usarse en otras tablas
3. **Testabilidad**: Componentes pequeños son más fáciles de testear
4. **Legibilidad**: Código más fácil de entender y navegar
5. **Escalabilidad**: Más fácil agregar nuevas funcionalidades

## Principios Aplicados

- ✅ Un archivo responde una sola pregunta
- ✅ Separación de UI, lógica y datos
- ✅ Componentes ≤ 150 líneas (ideal)
- ✅ Sin dependencias circulares entre módulos
- ✅ Imports claros desde `shared` hacia `modules` y `core`
