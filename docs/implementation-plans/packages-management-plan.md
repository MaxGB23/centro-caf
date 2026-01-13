---
title: Package Definitions Management UI Implementation Plan
status: Draft
priority: High
---

# 📦 Plan de Implementación: Gestión de Definiciones de Paquetes (UI)

Este documento detalla la planificación para la implementación de la interfaz de administración del **Catálogo de Paquetes** (Definiciones).

## 1. Objetivos
- Crear la vista de administración en `/dashboard/administracion/paquetes`.
- Implementar una `DataTable` sencilla (sin paginación ni filtros complejos).
- Preparar la estructura para futuras operaciones CRUD.
- **Campos Requeridos**: ID (Código), Nombre, Cantidad de sesiones, Costo, Estatus.

## 2. Arquitectura de Archivos

Se creará un **nuevo módulo** llamado `package-definitions` para distinguir el catálogo de las instancias de paquetes de clientes.

### 📂 Estructura de Directorios Propuesta

```text
src/
├── app/
│   └── (dashboard)/
│       └── dashboard/
│           └── (administracion)/
│               └── administracion/
│                   └── paquetes/
│                       └── page.tsx           <-- Server Component
├── modules/
│   └── package-definitions/                   <-- NEW MODULE
│       ├── components/
│       │   ├── actions/                       <-- (Future) Server Actions
│       │   ├── dialogs/                       <-- UI Placeholders with inputs
│       │   │   ├── create-package-def-dialog.tsx
│       │   │   ├── update-package-def-dialog.tsx
│       │   │   └── delete-package-def-dialog.tsx
│       │   └── tables/
│       │       ├── packages-def-table.tsx     <-- Simple Client Component Table
│       │       └── packages-def-columns.tsx   <-- Column Definitions
│       └── schemas.ts                         <-- Zod Schemas
```

## 3. Detalles de Implementación

### 3.1. Esquema de Datos (`src/modules/package-definitions/schemas.ts`)

```typescript
export const packageDefSchema = z.object({
  id: z.string(),          // ID manual (ej: "S1")
  name: z.string(),        // Nombre legible
  sessions: z.number(),    // Cantidad de sesiones
  price: z.number(),       // Precio base
  status: z.enum(["Activo", "Inactivo"]), // Reutiliza conceptos simples
});

export type PackageDef = z.infer<typeof packageDefSchema>;
```

### 3.2. Página (`page.tsx`)
- Server Component simple.
- No requiere validación compleja de URL (sin paginación/filtros).
- Renderiza la tabla con datos mock.

```typescript
// Mock Data Examples
// { id: "S1", name: "1 sesión", sessions: 1, price: 350, status: "Activo" }
```

### 3.3. Tabla (`packages-def-table.tsx`)
- Implementación ligera de `useReactTable`.
- **Sin** `nuqs`.
- **Sin** Paginación (se asume lista corta).
- **Sin** Buscador ni filtros, no es necesario buscar ya que hay pocos paquetes.

### 3.4. Columnas (`packages-def-columns.tsx`)
- **ID**: Celda simple.
- **Nombre**: Texto.
- **Sesiones**: Número centrado.
- **Costo**: Formato moneda.
- **Estatus**: `Badge` (Activo variant default, Inactivo variant secondary).
- **Acciones**: Botones que abren los Dialogs correspondientes.

### 3.5. Dialogs
- **Create/Update**: Formularios con inputs (`Input`, `NumberInput`, `Select`) maquetados.
- **Delete**: Dialog de confirmación.
- **Comportamiento**: Los botones de "Guardar" o "Eliminar" no harán nada (o harán un console.log), pero la UI debe ser funcional (apertura/cierre).

## 4. Pasos de Ejecución

1.  **Estructura**: Crear directorios en `modules/package-definitions`.
2.  **Esquemas**: Definir el tipo `PackageDef`.
3.  **UI Components**: Crear los Dialogs (Create/Update/Delete) con los campos visuales.
4.  **Tabla y Columnas**: Implementar la tabla simplificada.
5.  **Página principal**: Ensamblar en `/dashboard/administracion/paquetes/page.tsx`.
