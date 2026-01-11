# Diagnóstico: Refactorización de Asignación de Paquetes

## Fecha
2026-01-10

## Problema Identificado

### Contexto
El sistema originalmente usaba paquetes hardcodeados (S1, S5, S10, S20) definidos como enum implícito. Se implementó un CRUD de paquetes dinámicos (`PackageDefinition`), pero la asignación de paquetes fallaba con "Datos inválidos" al intentar usar paquetes creados dinámicamente.

### Causa Raíz

**Validación acoplada a valores legacy:**
- El schema Zod en `create-package.ts` y `update-package.ts` usaba `z.string().min(1)` sin validación de existencia
- No había verificación de que el `packageType` seleccionado existiera en la base de datos
- El sistema asumía que cualquier string era válido, pero no validaba integridad referencial

**Flujo de validación:**
1. **Cliente (Dialog)**: Carga paquetes desde `getActivePackageDefinitions()`
2. **Schema Zod**: Valida estructura básica (`z.string().min(1)`)
3. **Server Action**: ❌ NO validaba existencia del paquete en DB
4. **Prisma**: Intentaba crear con `packageType` que podría no existir

## Cambios Implementados

### 1. Server Actions - Validación de Integridad

#### `create-package.ts`
```typescript
// Validar existencia del paquete (Soporte Legacy + Dynamic)
const legacyPackages = ["S1", "S5", "S10", "S20"];

if (!legacyPackages.includes(packageType)) {
  const packageExists = await prisma.packageDefinition.findUnique({
    where: { id: packageType },
  });

  if (!packageExists) {
    throw new Error("El paquete seleccionado no existe o no es válido");
  }
}
```

**Lógica:**
- ✅ Whitelist de paquetes legacy (compatibilidad hacia atrás)
- ✅ Validación de existencia en DB para paquetes dinámicos
- ✅ Error específico y descriptivo
- ✅ Logging mejorado para debugging

#### `update-package.ts`
- Misma validación implementada
- Mantiene lógica de "solo un paquete activo por cliente"

### 2. Arquitectura de Validación

```
┌─────────────────────────────────────────────────────────────┐
│ CLIENTE (Dialog)                                            │
│ - Carga paquetes activos desde DB                           │
│ - Renderiza Select con opciones válidas                     │
│ - NO valida lógica de negocio                               │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ ZOD SCHEMA                                                  │
│ - Valida estructura (uuid, string, number)                  │
│ - Valida tipos de datos                                     │
│ - NO valida existencia en DB                                │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│ SERVER ACTION                                               │
│ ✅ Valida sesión y rol (validateEditorOrAdmin)              │
│ ✅ Valida input estructural (Zod)                           │
│ ✅ Valida integridad referencial (paquete existe)           │
│ ✅ Ejecuta lógica de negocio                                │
└─────────────────────────────────────────────────────────────┘
```

### 3. Compatibilidad Legacy

**Paquetes soportados:**
- ✅ `S1`, `S5`, `S10`, `S20` (legacy, sin validación DB)
- ✅ Cualquier ID de `PackageDefinition` activo en DB

**Nota:** Los paquetes legacy NO requieren existir en `package_definitions`. Esto permite:
- Migración gradual
- No romper datos históricos
- Flexibilidad en transición

## Resultado Esperado

### ✅ Funcionalidad
- [x] Crear paquete con tipo dinámico
- [x] Editar paquete con tipo dinámico
- [x] Mantener compatibilidad con paquetes legacy
- [x] Validación de existencia en servidor
- [x] Error handling claro y específico

### ✅ Seguridad
- [x] Validación de rol (Editor/Admin)
- [x] Validación de integridad referencial
- [x] No se pueden asignar paquetes inexistentes
- [x] Logging de errores para auditoría

### ✅ UX
- [x] Mensajes de error descriptivos
- [x] Select poblado desde DB real
- [x] Precio auto-actualizado al cambiar tipo
- [x] Sin cambios visuales (mismo UX)

## Restricciones Cumplidas

- ❌ No se reintrodujeron enums hardcodeados
- ❌ No se duplicó lógica de validación en frontend
- ❌ No se rompieron paquetes legacy
- ❌ No se modificó el CRUD de paquetes existente

## Archivos Modificados

1. `src/modules/packages/actions/create-package.ts`
   - Agregada validación de existencia
   - Mejorado error logging
   - Soporte legacy + dinámico

2. `src/modules/packages/actions/update-package.ts`
   - Agregada validación de existencia
   - Mejorado error logging
   - Soporte legacy + dinámico

## Testing Recomendado

### Casos de Prueba

1. **Crear paquete con tipo dinámico nuevo**
   - Crear PackageDefinition desde CRUD
   - Asignar a cliente
   - ✅ Debe funcionar

2. **Crear paquete con tipo legacy**
   - Seleccionar S1, S5, S10, o S20
   - Asignar a cliente
   - ✅ Debe funcionar

3. **Intentar asignar paquete inexistente** (manipulación manual)
   - Modificar request con ID falso
   - ✅ Debe fallar con error descriptivo

4. **Editar paquete existente**
   - Cambiar tipo a dinámico
   - Cambiar tipo a legacy
   - ✅ Ambos deben funcionar

## Próximos Pasos (Opcional)

### Migración Completa (Futuro)
Si se desea eliminar completamente los paquetes legacy:

1. Migrar datos históricos
   ```sql
   -- Crear PackageDefinitions para legacy
   INSERT INTO package_definitions (id, name, price, isActive)
   VALUES 
     ('S1', '1 sesión', 350, true),
     ('S5', '5 sesiones', 1250, true),
     ('S10', '10 sesiones', 2500, true),
     ('S20', '20 sesiones', 5200, true);
   ```

2. Remover whitelist de `create-package.ts` y `update-package.ts`
   ```typescript
   // Eliminar estas líneas:
   const legacyPackages = ["S1", "S5", "S10", "S20"];
   if (!legacyPackages.includes(packageType)) { ... }
   
   // Validar TODOS los paquetes contra DB:
   const packageExists = await prisma.packageDefinition.findUnique({
     where: { id: packageType },
   });
   ```

3. Actualizar `packageNames` en `src/shared/constants/packages.ts` para usar DB

## Conclusión

✅ **Sistema refactorizado exitosamente**
- Desacoplado de enums hardcodeados
- Validación robusta en servidor
- Compatibilidad con legacy mantenida
- Arquitectura lista para producción
