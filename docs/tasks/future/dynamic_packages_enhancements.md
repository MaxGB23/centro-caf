# �️ Feature: Eliminación Segura de Definiciones de Paquetes

## Contexto

Actualmente, las definiciones de paquetes (`PackageDefinition`) pueden acumular entradas obsoletas o de prueba que ya no se utilizan. Sin embargo, eliminar una definición de paquete que está asociada a clientes existentes podría romper la integridad referencial y causar problemas en el sistema.

## Objetivo

Implementar una funcionalidad de eliminación segura que:
1. **Permita eliminar** definiciones de paquetes que **NO** están asociadas a ningún cliente
2. **Bloquee la eliminación** de definiciones que **SÍ** están en uso
3. **Informe al usuario** de manera clara por qué no se puede eliminar un paquete

## Requerimientos Funcionales

### 1. � Validación Pre-Eliminación

Antes de eliminar una `PackageDefinition`, el sistema debe verificar:

```typescript
// Pseudocódigo
const isInUse = await prisma.clientPackage.count({
  where: { packageType: packageDefinitionId }
}) > 0;

if (isInUse) {
  // Bloquear eliminación
  return { 
    success: false, 
    error: "No se puede eliminar este paquete porque está asociado a uno o más clientes" 
  };
}
```

### 2. 🚫 Bloqueo de Eliminación

**Condiciones para bloquear:**
- [x] Existe al menos un `ClientPackage` con `packageType === packageDefinitionId`

**Acción:**
- Mostrar un modal/dialog explicativo
- Incluir información útil (ej: número de clientes afectados)

### 3. ✅ Eliminación Permitida

**Condiciones para permitir:**
- [x] NO existe ningún `ClientPackage` asociado
- [x] El paquete fue creado por error o es de prueba

**Acción:**
- Eliminar físicamente el registro de `PackageDefinition`
- Mostrar confirmación de éxito

### 4. 💬 Mensajes al Usuario

#### Modal de Bloqueo (Ejemplo):
```
❌ No se puede eliminar este paquete

Este paquete está actualmente asociado a 5 cliente(s).

Para mantener la integridad de los datos históricos, no es posible eliminarlo.

Alternativas:
• Cambiar el estado a "Inactivo" para ocultarlo de nuevas asignaciones
• Contactar al administrador si es necesario eliminar datos

[Entendido]
```

#### Modal de Confirmación (Ejemplo):
```
⚠️ ¿Estás seguro?

Estás a punto de eliminar permanentemente la definición:
"Paquete 5 Sesiones - $1,400"

Esta acción no se puede deshacer.

[Cancelar] [Eliminar]
```

## Implementación Técnica

### Server Action: `delete-package-definition.ts`

```typescript
export async function deletePackageDefinition(packageId: string) {
  await validateSession();
  
  // 1. Verificar si está en uso
  const usageCount = await prisma.clientPackage.count({
    where: { packageType: packageId }
  });
  
  if (usageCount > 0) {
    return {
      success: false,
      error: `No se puede eliminar. Este paquete está asociado a ${usageCount} cliente(s).`,
      inUse: true,
      affectedClients: usageCount
    };
  }
  
  // 2. Eliminar si no está en uso
  await prisma.packageDefinition.delete({
    where: { id: packageId }
  });
  
  revalidateTag("package-definitions");
  
  return { success: true };
}
```

### UI Component: `delete-package-def-dialog.tsx`

- Botón de eliminar en la tabla de administración
- Dialog de confirmación
- Dialog de error (si está en uso)
- Manejo de estados de loading

## Casos de Uso

### ✅ Caso 1: Paquete de Prueba
**Escenario:** Se creó "Paquete Test - $1" para probar el sistema  
**Resultado:** Se elimina sin problemas

### ❌ Caso 2: Paquete Activo
**Escenario:** "Paquete 10 Sesiones" tiene 15 clientes asociados  
**Resultado:** Se bloquea con mensaje explicativo

### ✅ Caso 3: Paquete Obsoleto Sin Uso
**Escenario:** "Paquete Promoción 2025" nunca se vendió  
**Resultado:** Se elimina sin problemas

## Notas Adicionales

- **NO implementar soft delete:** El usuario prefiere eliminación física para evitar "basura" en la DB
- **Alternativa sugerida:** Si un paquete está en uso pero ya no se vende, cambiar su estado a "Inactivo" en lugar de eliminarlo
- **Integridad referencial:** Prisma debe mantener la relación `ClientPackage.packageType -> PackageDefinition.id` para prevenir eliminaciones accidentales

## Prioridad

**Media** - Feature de mantenimiento que mejora la limpieza de datos sin afectar funcionalidad crítica.
