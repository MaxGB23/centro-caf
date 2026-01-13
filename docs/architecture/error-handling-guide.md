# Guía: Manejo Centralizado de Errores

## Archivos Clave

1. **`src/core/errors/error-codes.ts`** - Códigos de error centralizados
2. **`src/core/auth/auth-errors.ts`** - Mapeo de códigos a mensajes en español
3. **Server Actions** - Usan los códigos centralizados

---

## Beneficios de la Centralización

✅ **Sin Magic Strings**: `'P2002'` → `PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION`
✅ **Autocomplete**: TypeScript sugiere los códigos disponibles
✅ **Refactoring Seguro**: Cambiar un código actualiza todas las referencias
✅ **Documentación**: Los códigos están documentados en un solo lugar
✅ **Helpers Útiles**: Funciones como `isPrismaUniqueConstraintError()`

---

## Uso en Server Actions

### Patrón Básico

```typescript
import { PRISMA_ERROR_CODES, APP_ERROR_CODES } from "@/core/errors/error-codes";

export async function createResource(data: ResourceInput) {
    try {
        await prisma.resource.create({ data });
        return { success: true };
    } catch (error: any) {
        console.error("Error creating resource:", error);
        
        // Unique constraint violation
        if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
            return { success: false, error: APP_ERROR_CODES.RESOURCE_ALREADY_EXISTS };
        }
        
        // Generic error
        return { success: false, error: APP_ERROR_CODES.FAILED_TO_CREATE_RESOURCE };
    }
}
```

---

## Códigos de Error Disponibles

### Prisma (Database)

| Código | Constante | Descripción |
|:-------|:----------|:------------|
| `P2002` | `UNIQUE_CONSTRAINT_VIOLATION` | Campo único duplicado |
| `P2003` | `FOREIGN_KEY_CONSTRAINT_FAILED` | Violación de foreign key |
| `P2025` | `RECORD_NOT_FOUND` | Registro no encontrado |

### Aplicación (Custom)

| Código | Uso |
|:-------|:----|
| `USER_ALREADY_EXISTS` | Email de usuario duplicado |
| `PACKAGE_CODE_ALREADY_EXISTS` | Código de paquete duplicado |
| `FAILED_TO_CREATE_USER` | Error genérico al crear usuario |
| `FAILED_TO_UPDATE_PACKAGE` | Error genérico al actualizar paquete |

---

## Helpers Disponibles

### `isPrismaUniqueConstraintError(error)`
Verifica si el error es una violación de constraint único.

```typescript
if (isPrismaUniqueConstraintError(error)) {
    // Manejar duplicado
}
```

### `getUniqueConstraintField(error)`
Obtiene el campo que causó la violación.

```typescript
const field = getUniqueConstraintField(error);
if (field === 'email') {
    return { error: APP_ERROR_CODES.USER_ALREADY_EXISTS };
} else if (field === 'id') {
    return { error: APP_ERROR_CODES.PACKAGE_CODE_ALREADY_EXISTS };
}
```

---

## Agregar Nuevos Códigos

### 1. Agregar a `error-codes.ts`

```typescript
export const APP_ERROR_CODES = {
  // ... existentes
  
  // Nuevos códigos
  CLIENT_DNI_ALREADY_EXISTS: 'CLIENT_DNI_ALREADY_EXISTS',
  FAILED_TO_CREATE_CLIENT: 'FAILED_TO_CREATE_CLIENT',
} as const;
```

### 2. Agregar mensaje en `auth-errors.ts`

```typescript
export const AUTH_ERRORS_ES = {
  // ... existentes
  
  // Nuevos mensajes
  CLIENT_DNI_ALREADY_EXISTS: "Este DNI ya está registrado",
  FAILED_TO_CREATE_CLIENT: "No se pudo crear el cliente, intenta de nuevo",
} as const;
```

### 3. Usar en Server Action

```typescript
if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
    return { success: false, error: APP_ERROR_CODES.CLIENT_DNI_ALREADY_EXISTS };
}
```

---

## Ejemplo Completo: Paquetes

Ver: `docs/examples/package-actions-example.ts`

---

## Migración de Código Existente

### Antes (Magic Strings)
```typescript
if (error.code === 'P2002') {
    return { success: false, error: 'USER_ALREADY_EXISTS' };
}
```

### Después (Centralizado)
```typescript
if (error.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
    return { success: false, error: APP_ERROR_CODES.USER_ALREADY_EXISTS };
}
```

---

## Checklist para Nuevos Módulos

Cuando crees un nuevo módulo con Server Actions:

- [ ] Agregar códigos de error a `error-codes.ts`
- [ ] Agregar mensajes en español a `auth-errors.ts`
- [ ] Importar constantes en las actions
- [ ] Usar `PRISMA_ERROR_CODES` para errores de DB
- [ ] Usar `APP_ERROR_CODES` para errores de aplicación
- [ ] Considerar usar helpers (`isPrismaUniqueConstraintError`, etc.)
