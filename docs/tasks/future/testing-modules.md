# 🧪 Guía de Testing con Playwright - Package Definitions

---

## 📑 Tabla de Contenidos

1. [Contexto General](#contexto-general)
2. [Test Suites Overview](#test-suites-overview)
3. [DELETE: Eliminación Segura](#️-delete-eliminación-segura)
   - [Test 1-6: Delete Package Definition](#test-suite-delete-package-definitionspects)
4. [CREATE: Creación de Package Definitions](#-create-creación-de-package-definitions)
   - [Test 7-11: Create Package Definition](#test-suite-create-package-definitionspects)
5. [UPDATE: Edición de Package Definitions](#️-update-edición-de-package-definitions)
   - [Test 12-18: Update Package Definition](#test-suite-update-package-definitionspects)
6. [Consideraciones Adicionales](#consideraciones-adicionales-para-el-tester)
   - [Data Seeding](#data-seeding)
   - [Edge Cases](#edge-cases-a-probar)
   - [Accesibilidad](#accesibilidad)
   - [Responsive Design](#responsive-design)
   - [Performance](#performance)
7. [Herramientas y Helpers](#herramientas-y-helpers-sugeridos)
8. [Fixtures de Datos](#fixtures-de-datos-sugeridos)
9. [Referencias](#-referencias)
10. [Criterios de Aceptación](#-criterios-de-aceptación)

---

## Contexto General

Este documento proporciona una guía completa para diseñar tests de Playwright para el módulo de **Package Definitions** (Definiciones de Paquetes). Cubre las tres operaciones principales:

1. **Delete (Eliminación Segura)**: Validación de integridad referencial
2. **Create (Creación)**: Validación de unicidad de ID y campos numéricos
3. **Update (Edición)**: Restricciones de campos bloqueados e integridad histórica

### Objetivos de Testing

Los tests deben verificar:
- ✅ **Flujos exitosos** de todas las operaciones CRUD
- 🚫 **Bloqueos correctos** cuando hay restricciones (dependencias, validaciones)
- 🔐 **Permisos y seguridad** (solo ADMIN puede gestionar paquetes)
- 💬 **Experiencia de usuario** (mensajes claros, estados de loading)
- 📊 **Integridad de datos** (histórica y referencial)
- 🎯 **Validaciones dinámicas** (cupos, filtrado inteligente)

---

## Test Suites Overview

| Suite | Archivo | Tests | Descripción |
|-------|---------|-------|-------------|
| **Delete** | `delete-package-definition.spec.ts` | 6 | Eliminación segura con validación de uso |
| **Create** | `create-package-definition.spec.ts` | 5 | Creación con validación de ID único |
| **Update** | `update-package-definition.spec.ts` | 7 | Edición con campos bloqueados |

**Total:** 18 test cases principales + edge cases

---

## 🗑️ DELETE: Eliminación Segura

### Contexto para el Tester

La eliminación de Package Definitions implementa **validación de integridad referencial**. Los tests deben verificar:
1. **Flujo exitoso** de eliminación
2. **Bloqueo correcto** cuando hay dependencias
3. **Permisos y seguridad**
4. **Experiencia de usuario** (mensajes, estados de loading)

---

### Test Suite: `delete-package-definition.spec.ts`

#### Setup y Fixtures

```typescript
// Crear fixtures de datos de prueba
test.beforeEach(async ({ page }) => {
  // 1. Crear PackageDefinition sin clientes asociados (para eliminación exitosa)
  // 2. Crear PackageDefinition con ClientPackages asociados (para bloqueo)
  // 3. Login como usuario ADMIN
});
```

---

#### Test 1: Eliminación Exitosa de Paquete Sin Uso

**Objetivo:** Verificar que un paquete sin clientes asociados se elimine correctamente

```typescript
test('should delete package definition when not in use', async ({ page }) => {
  // 1. Navegar a la página de administración de paquetes
  // 2. Localizar el paquete de prueba sin clientes
  // 3. Click en botón de eliminar
  // 4. Verificar que aparezca dialog de confirmación
  // 5. Verificar que muestre información correcta del paquete
  // 6. Click en "Eliminar"
  // 7. Esperar estado de loading
  // 8. Verificar toast de éxito
  // 9. Verificar que el paquete desaparezca de la tabla
  // 10. Verificar en DB que el registro fue eliminado
});
```

**Assertions clave:**
- Dialog de confirmación visible
- Información del paquete correcta (nombre, precio)
- Toast con mensaje de éxito
- Paquete no aparece en tabla después de eliminación
- Registro eliminado de la base de datos

---

#### Test 2: Bloqueo de Eliminación por Paquete en Uso

**Objetivo:** Verificar que un paquete con clientes asociados NO se pueda eliminar

```typescript
test('should block deletion when package is in use', async ({ page }) => {
  // 1. Navegar a la página de administración de paquetes
  // 2. Localizar el paquete con clientes asociados
  // 3. Click en botón de eliminar
  // 4. Verificar que aparezca dialog de confirmación
  // 5. Click en "Eliminar"
  // 6. Esperar respuesta del servidor
  // 7. Verificar que aparezca dialog de bloqueo
  // 8. Verificar que muestre número correcto de clientes afectados
  // 9. Verificar que muestre alternativas sugeridas
  // 10. Click en "Entendido"
  // 11. Verificar que el paquete siga en la tabla
  // 12. Verificar en DB que el registro NO fue eliminado
});
```

**Assertions clave:**
- Dialog de bloqueo visible
- Mensaje de error descriptivo
- Número de clientes afectados correcto
- Alternativas sugeridas presentes
- Paquete permanece en tabla
- Registro NO eliminado de la base de datos

---

#### Test 3: Cancelación de Eliminación

**Objetivo:** Verificar que el usuario pueda cancelar la operación

```typescript
test('should cancel deletion when user clicks cancel', async ({ page }) => {
  // 1. Navegar a la página de administración de paquetes
  // 2. Click en botón de eliminar de cualquier paquete
  // 3. Verificar que aparezca dialog de confirmación
  // 4. Click en "Cancelar"
  // 5. Verificar que el dialog se cierre
  // 6. Verificar que el paquete siga en la tabla
  // 7. Verificar que NO haya toast de éxito o error
});
```

**Assertions clave:**
- Dialog se cierra correctamente
- No se ejecuta la eliminación
- No hay toasts mostrados
- Paquete permanece en tabla

---

#### Test 4: Permisos - Usuario No ADMIN

**Objetivo:** Verificar que usuarios sin permisos no puedan eliminar

```typescript
test('should hide delete button for non-admin users', async ({ page }) => {
  // 1. Logout del usuario ADMIN
  // 2. Login como usuario con rol USER o INSTRUCTOR
  // 3. Navegar a la página de administración de paquetes (si tiene acceso)
  // 4. Verificar que NO aparezca botón de eliminar en ninguna fila
  // 5. (Opcional) Intentar llamar directamente al server action
  // 6. Verificar que se rechace con error de permisos
});
```

**Assertions clave:**
- Botón de eliminar no visible para no-ADMIN
- Server action rechaza peticiones sin permisos
- Mensaje de error apropiado si se intenta acceso directo

---

#### Test 5: Manejo de Errores de Red

**Objetivo:** Verificar comportamiento ante errores de conexión

```typescript
test('should handle network errors gracefully', async ({ page }) => {
  // 1. Configurar interceptor para simular error de red
  // 2. Navegar a la página de administración de paquetes
  // 3. Click en botón de eliminar
  // 4. Click en "Eliminar" en dialog de confirmación
  // 5. Verificar que se muestre toast de error
  // 6. Verificar que el dialog se cierre o permanezca abierto según diseño
  // 7. Verificar que el paquete siga en la tabla
});
```

**Assertions clave:**
- Toast de error visible
- Mensaje de error descriptivo
- UI no queda en estado inconsistente
- Paquete permanece en tabla

---

#### Test 6: Estados de Loading

**Objetivo:** Verificar que los estados de carga se muestren correctamente

```typescript
test('should show loading state during deletion', async ({ page }) => {
  // 1. Configurar delay en la respuesta del servidor
  // 2. Navegar a la página de administración de paquetes
  // 3. Click en botón de eliminar
  // 4. Click en "Eliminar" en dialog de confirmación
  // 5. Verificar que aparezca indicador de loading (spinner, botón deshabilitado)
  // 6. Verificar que no se pueda cerrar el dialog durante loading
  // 7. Esperar a que termine la operación
  // 8. Verificar que el estado de loading desaparezca
});
```

**Assertions clave:**
- Indicador de loading visible durante operación
- Botones deshabilitados durante loading
- Dialog no se puede cerrar durante operación
- Estados se limpian correctamente al finalizar

---

## ➕ CREATE: Creación de Package Definitions

### Contexto para el Tester

La creación de Package Definitions permite a los administradores definir nuevos tipos de paquetes dinámicamente. Los tests deben verificar:
1. **Validación de ID único** (no duplicados)
2. **Formato de ID correcto** (solo letras, números, guiones)
3. **Validación de campos numéricos** (sesiones >= 1, precio > 0)
4. **Estado por defecto** ("Activo")
5. **Permisos** (solo ADMIN)

---

### Test Suite: `create-package-definition.spec.ts`

#### Contexto

La creación de Package Definitions permite a los administradores definir nuevos tipos de paquetes con:
- **ID manual** (ej: "S12", "P_PROMO") - Solo letras, números y guiones
- **Validación de unicidad** del ID
- **Campos numéricos** para sesiones y precio
- **Estado por defecto** "Activo"

---

#### Test 7: Creación Exitosa de Package Definition

**Objetivo:** Verificar que un administrador puede crear un nuevo tipo de paquete

```typescript
test('should create new package definition successfully', async ({ page }) => {
  // 1. Navegar a /dashboard/administracion/paquetes
  // 2. Click en botón "Crear Paquete"
  // 3. Verificar que aparezca dialog de creación
  // 4. Ingresar ID único (ej: "TEST_PKG")
  // 5. Ingresar nombre (ej: "Paquete de Prueba")
  // 6. Ingresar número de sesiones (ej: 8)
  // 7. Ingresar precio (ej: 1200.50)
  // 8. (Opcional) Ingresar descripción
  // 9. Click en "Crear"
  // 10. Verificar toast de éxito
  // 11. Verificar que el nuevo paquete aparezca en la tabla
  // 12. Verificar en DB que el registro fue creado con estado "Activo"
});
```

**Assertions clave:**
- Dialog de creación visible
- Todos los campos editables
- ID acepta solo caracteres válidos (letras, números, guiones)
- Toast de éxito mostrado
- Nuevo paquete visible en tabla con badge "Activo"
- Registro creado en DB con todos los campos correctos

---

#### Test 8: Validación de ID Único

**Objetivo:** Verificar que no se puedan crear paquetes con IDs duplicados

```typescript
test('should prevent duplicate package IDs', async ({ page }) => {
  // 1. Crear un paquete con ID "DUP_TEST" (fixture o manualmente)
  // 2. Navegar a /dashboard/administracion/paquetes
  // 3. Click en "Crear Paquete"
  // 4. Intentar ingresar el mismo ID "DUP_TEST"
  // 5. Completar los demás campos
  // 6. Click en "Crear"
  // 7. Verificar que se muestre error de validación
  // 8. Verificar que el dialog permanezca abierto
  // 9. Verificar que NO se cree un registro duplicado en DB
});
```

**Assertions clave:**
- Mensaje de error claro: "Este ID ya existe"
- Dialog no se cierra
- No se crea registro duplicado
- Usuario puede corregir el ID sin perder otros datos

---

#### Test 9: Validación de Formato de ID

**Objetivo:** Verificar que el ID solo acepte caracteres válidos

```typescript
test('should validate ID format (alphanumeric and hyphens only)', async ({ page }) => {
  // 1. Navegar a /dashboard/administracion/paquetes
  // 2. Click en "Crear Paquete"
  // 3. Intentar ingresar IDs inválidos:
  //    - Con espacios: "TEST PKG"
  //    - Con caracteres especiales: "TEST@PKG"
  //    - Con puntos: "TEST.PKG"
  // 4. Verificar que se muestre error de validación en cada caso
  // 5. Ingresar ID válido: "TEST_PKG-123"
  // 6. Verificar que se acepte sin errores
});
```

**Assertions clave:**
- Validación en tiempo real o al submit
- Mensajes de error descriptivos
- IDs válidos: "S1", "P_OFERTA", "TEST-123", "PKG_2026"
- IDs inválidos: con espacios, @, #, $, %, etc.

---

#### Test 10: Validación de Campos Numéricos

**Objetivo:** Verificar que sesiones y precio acepten solo valores válidos

```typescript
test('should validate numeric fields (sessions and price)', async ({ page }) => {
  // 1. Navegar a /dashboard/administracion/paquetes
  // 2. Click en "Crear Paquete"
  // 3. Intentar ingresar valores inválidos:
  //    - Sesiones: 0, -5, "abc", decimales (1.5)
  //    - Precio: -100, "xyz"
  // 4. Verificar errores de validación
  // 5. Ingresar valores válidos:
  //    - Sesiones: 1, 10, 100 (enteros positivos)
  //    - Precio: 100, 1500.50, 0.01 (decimales positivos)
  // 6. Verificar que se acepten
});
```

**Assertions clave:**
- Sesiones: entero positivo >= 1
- Precio: decimal positivo > 0
- Mensajes de error claros para cada validación
- Inputs numéricos con formato apropiado

---

#### Test 11: Cancelación de Creación

**Objetivo:** Verificar que se pueda cancelar sin crear el paquete

```typescript
test('should cancel creation without saving', async ({ page }) => {
  // 1. Navegar a /dashboard/administracion/paquetes
  // 2. Click en "Crear Paquete"
  // 3. Llenar todos los campos
  // 4. Click en "Cancelar"
  // 5. Verificar que el dialog se cierre
  // 6. Verificar que NO se haya creado ningún registro en DB
  // 7. Verificar que NO haya toast de éxito
});
```

**Assertions clave:**
- Dialog se cierra correctamente
- No se crea registro en DB
- No hay toasts mostrados
- Tabla permanece sin cambios

---

## ✏️ UPDATE: Edición de Package Definitions

### Contexto para el Tester

La edición de Package Definitions tiene **restricciones críticas** para mantener integridad histórica. Los tests deben verificar:
1. **Campos editables**: Nombre, Precio, Estado, Descripción
2. **Campos bloqueados**: ID, Número de Sesiones (read-only)
3. **Integridad histórica**: Cambios de precio NO afectan paquetes ya vendidos
4. **Filtrado inteligente**: Paquetes inactivos solo visibles al editar paquetes existentes
5. **Validación de cupo dinámico**: Límite de sesiones se respeta según PackageDefinition

**Razón de restricciones:** Cambiar ID o sesiones afectaría retroactivamente paquetes ya vendidos y rompería integridad de datos históricos.

---

### Test Suite: `update-package-definition.spec.ts`

#### Contexto

La edición de Package Definitions tiene **restricciones críticas** para mantener integridad histórica:
- ✅ **Editable:** Nombre, Precio, Estado, Descripción
- 🚫 **Bloqueado:** ID, Número de Sesiones (read-only)

**Razón:** Cambiar sesiones afectaría retroactivamente paquetes ya vendidos.

---

#### Test 12: Edición Exitosa de Campos Permitidos

**Objetivo:** Verificar que se puedan editar nombre, precio y descripción

```typescript
test('should update allowed fields (name, price, description)', async ({ page }) => {
  // 1. Crear paquete de prueba con datos iniciales
  // 2. Navegar a /dashboard/administracion/paquetes
  // 3. Click en botón de editar del paquete
  // 4. Verificar que aparezca dialog de edición
  // 5. Modificar nombre: "Paquete Actualizado"
  // 6. Modificar precio: 1800.00
  // 7. Modificar descripción: "Nueva descripción"
  // 8. Verificar que ID y Sesiones estén deshabilitados (read-only)
  // 9. Click en "Guardar"
  // 10. Verificar toast de éxito
  // 11. Verificar que los cambios se reflejen en la tabla
  // 12. Verificar en DB que se actualizaron los campos correctos
});
```

**Assertions clave:**
- Dialog de edición visible
- Campos ID y Sesiones deshabilitados (disabled/read-only)
- Campos Nombre, Precio, Descripción editables
- Toast de éxito mostrado
- Cambios reflejados en tabla y DB
- ID y Sesiones NO cambiaron en DB

---

#### Test 13: Campos Bloqueados No Editables

**Objetivo:** Verificar que ID y Sesiones no se puedan modificar

```typescript
test('should prevent editing ID and sessions (read-only)', async ({ page }) => {
  // 1. Crear paquete: ID="LOCKED_PKG", sessions=5
  // 2. Navegar a /dashboard/administracion/paquetes
  // 3. Click en editar
  // 4. Verificar que input de ID esté deshabilitado
  // 5. Verificar que input de Sesiones esté deshabilitado
  // 6. Intentar modificar mediante DevTools (si aplica)
  // 7. Verificar que el server action rechace cambios a estos campos
  // 8. Modificar solo precio
  // 9. Guardar
  // 10. Verificar en DB que ID y sessions NO cambiaron
});
```

**Assertions clave:**
- Inputs de ID y Sesiones con atributo `disabled` o `readOnly`
- Visualmente distintos (ej: fondo gris, cursor not-allowed)
- Server action ignora/rechaza cambios a campos bloqueados
- DB mantiene valores originales de ID y sessions

---

#### Test 14: Integridad Histórica de Precios

**Objetivo:** Verificar que cambios de precio NO afecten paquetes ya vendidos

```typescript
test('should not affect existing client packages when price changes', async ({ page }) => {
  // Setup:
  // 1. Crear PackageDefinition "HIST_TEST" con precio 1000
  // 2. Crear ClientPackage asociado a un cliente con totalPrice=1000
  
  // Test:
  // 3. Navegar a /dashboard/administracion/paquetes
  // 4. Editar "HIST_TEST" y cambiar precio a 1500
  // 5. Guardar cambios
  // 6. Verificar en DB:
  //    - PackageDefinition.price = 1500 (actualizado)
  //    - ClientPackage.totalPrice = 1000 (NO cambió)
  // 7. Crear un NUEVO ClientPackage con "HIST_TEST"
  // 8. Verificar que el nuevo paquete use precio 1500
});
```

**Assertions clave:**
- PackageDefinition.price se actualiza correctamente
- ClientPackages existentes mantienen su `totalPrice` original
- Nuevos ClientPackages usan el precio actualizado
- No hay actualizaciones en cascada de precios históricos

---

#### Test 15: Toggle de Estado (Activo ↔ Inactivo)

**Objetivo:** Verificar que se pueda cambiar el estado del paquete

```typescript
test('should toggle package status between Active and Inactive', async ({ page }) => {
  // 1. Crear paquete con status "Activo"
  // 2. Navegar a /dashboard/administracion/paquetes
  // 3. Click en botón de cambiar estado (o editar y cambiar status)
  // 4. Verificar dialog de confirmación (si aplica)
  // 5. Confirmar cambio a "Inactivo"
  // 6. Verificar toast de éxito
  // 7. Verificar que el badge cambie a "Inactivo" en la tabla
  // 8. Verificar en DB que status = "Inactivo"
  // 9. Repetir proceso para volver a "Activo"
});
```

**Assertions clave:**
- Badge de estado actualizado en UI
- Toast de confirmación
- DB refleja el nuevo estado
- Paquetes inactivos NO aparecen en selectores de creación
- Paquetes inactivos SÍ aparecen al editar paquetes existentes que los usan

---

#### Test 16: Filtrado Inteligente en Selectores

**Objetivo:** Verificar que los selectores muestren paquetes según el contexto

```typescript
test('should filter package definitions in selectors intelligently', async ({ page }) => {
  // Setup:
  // 1. Crear PackageDefinition "ACTIVE_PKG" con status="Activo"
  // 2. Crear PackageDefinition "INACTIVE_PKG" con status="Inactivo"
  // 3. Crear Cliente con ClientPackage usando "INACTIVE_PKG"
  
  // Test - Crear nuevo paquete:
  // 4. Navegar a página de cliente
  // 5. Click en "Crear Paquete"
  // 6. Abrir selector de tipo de paquete
  // 7. Verificar que SOLO aparezca "ACTIVE_PKG"
  // 8. Verificar que "INACTIVE_PKG" NO aparezca
  
  // Test - Editar paquete existente:
  // 9. Click en editar el ClientPackage que usa "INACTIVE_PKG"
  // 10. Abrir selector de tipo de paquete
  // 11. Verificar que aparezcan "ACTIVE_PKG" + "INACTIVE_PKG"
  // 12. Verificar que "INACTIVE_PKG" esté seleccionado por defecto
});
```

**Assertions clave:**
- **Al Crear:** Solo paquetes con status="Activo"
- **Al Editar:** Paquetes activos + el paquete actual (aunque esté inactivo)
- Selector muestra información completa (nombre, sesiones, precio)
- No se rompen referencias a paquetes inactivos existentes

---

#### Test 17: Validación de Cupo Dinámico

**Objetivo:** Verificar que el límite de sesiones se respete según PackageDefinition

```typescript
test('should enforce session limits based on package definition', async ({ page }) => {
  // Setup:
  // 1. Crear PackageDefinition "LIMIT_TEST" con sessions=3
  // 2. Crear Cliente con ClientPackage usando "LIMIT_TEST"
  
  // Test:
  // 3. Navegar a página de sesiones del cliente
  // 4. Crear sesión 1 - Verificar éxito
  // 5. Crear sesión 2 - Verificar éxito
  // 6. Crear sesión 3 - Verificar éxito
  // 7. Intentar crear sesión 4
  // 8. Verificar que se muestre error: "Límite de sesiones alcanzado"
  // 9. Verificar que NO se cree la sesión 4 en DB
  // 10. Verificar que el contador muestre "3/3 sesiones usadas"
});
```

**Assertions clave:**
- Sistema respeta el límite de `PackageDefinition.sessions`
- Mensaje de error claro al alcanzar el límite
- No se pueden crear sesiones adicionales
- Contador de sesiones preciso en UI
- Validación tanto en frontend como backend

---

#### Test 18: Cancelación de Edición

**Objetivo:** Verificar que se puedan descartar cambios sin guardar

```typescript
test('should cancel edit without saving changes', async ({ page }) => {
  // 1. Crear paquete con datos iniciales
  // 2. Navegar a /dashboard/administracion/paquetes
  // 3. Click en editar
  // 4. Modificar nombre y precio
  // 5. Click en "Cancelar"
  // 6. Verificar que el dialog se cierre
  // 7. Verificar que los datos originales permanezcan en la tabla
  // 8. Verificar en DB que NO se guardaron los cambios
});
```

**Assertions clave:**
- Dialog se cierra correctamente
- Cambios no se guardan en DB
- Tabla muestra datos originales
- No hay toasts de éxito

---

### Consideraciones Adicionales para el Tester

#### Data Seeding
- Crear fixtures específicos para cada test
- Limpiar datos después de cada test
- Usar transacciones de DB si es posible para rollback automático

#### Edge Cases a Probar

**Delete Package Definition:**
- [ ] Paquete con 1 cliente asociado (caso límite)
- [ ] Paquete con muchos clientes asociados (ej: 100+)
- [ ] Eliminación simultánea del mismo paquete (race condition)
- [ ] Paquete que se asocia a un cliente mientras está abierto el dialog
- [ ] Caracteres especiales en nombre de paquete

**Create Package Definition:**
- [ ] ID con longitud máxima permitida
- [ ] ID con caracteres en el límite (guiones, números, letras)
- [ ] Creación simultánea de paquetes con el mismo ID (race condition)
- [ ] Precio con muchos decimales (ej: 1234.567890)
- [ ] Sesiones con valor muy alto (ej: 999)
- [ ] Descripción muy larga o con caracteres especiales
- [ ] Crear paquete mientras otro admin está creando uno similar

**Update Package Definition:**
- [ ] Editar paquete mientras otro admin lo está editando (race condition)
- [ ] Cambiar precio a 0 o valores muy pequeños (ej: 0.01)
- [ ] Cambiar precio a valores muy altos (ej: 999999.99)
- [ ] Editar paquete que tiene ClientPackages en múltiples estados
- [ ] Toggle estado múltiples veces rápidamente
- [ ] Editar paquete que está siendo usado en una sesión activa
- [ ] Nombre con caracteres Unicode o emojis

**Filtrado Inteligente:**
- [ ] Cliente con múltiples paquetes, algunos activos y otros inactivos
- [ ] Cambiar estado de paquete mientras el selector está abierto
- [ ] Paquete que cambia de Activo a Inactivo mientras se está creando un ClientPackage
- [ ] Selector con muchos paquetes (ej: 50+ definiciones)

#### Accesibilidad
- [ ] Verificar que los dialogs sean accesibles con teclado (Tab, Enter, Esc)
- [ ] Verificar roles ARIA apropiados
- [ ] Verificar que los mensajes de error sean anunciados por lectores de pantalla

#### Responsive Design
- [ ] Probar en diferentes tamaños de pantalla (móvil, tablet, desktop)
- [ ] Verificar que los dialogs se muestren correctamente en todas las resoluciones

#### Performance
- [ ] Medir tiempo de respuesta del server action
- [ ] Verificar que la tabla se actualice eficientemente después de eliminación
- [ ] Probar con gran cantidad de paquetes en la tabla (ej: 500+)

---

### Herramientas y Helpers Sugeridos

```typescript
// helpers/package-definition-helpers.ts

/**
 * Crear PackageDefinition de prueba
 */
export async function createTestPackageDefinition(options?: {
  id?: string;
  name?: string;
  sessions?: number;
  price?: number;
  status?: "Activo" | "Inactivo";
  description?: string;
  withClients?: number; // Número de clientes a asociar
}) {
  const packageDef = await prisma.packageDefinition.create({
    data: {
      id: options?.id ?? `TEST_${Date.now()}`,
      name: options?.name ?? "Paquete de Prueba",
      sessions: options?.sessions ?? 5,
      price: options?.price ?? 1000,
      status: options?.status ?? "Activo",
      description: options?.description,
    },
  });

  // Si se especifica, crear ClientPackages asociados
  if (options?.withClients && options.withClients > 0) {
    for (let i = 0; i < options.withClients; i++) {
      const client = await createTestClient({ name: `Cliente Test ${i}` });
      await createTestClientPackage({
        clientId: client.id,
        packageType: packageDef.id,
        totalPrice: packageDef.price,
      });
    }
  }

  return packageDef;
}

/**
 * Eliminar todos los PackageDefinitions de prueba
 */
export async function deleteAllTestPackageDefinitions() {
  await prisma.packageDefinition.deleteMany({
    where: {
      id: { startsWith: "TEST_" },
    },
  });
}

/**
 * Obtener número de clientes asociados a un paquete
 */
export async function getPackageUsageCount(packageId: string) {
  return await prisma.clientPackage.count({
    where: { packageType: packageId },
  });
}

/**
 * Verificar que un ID de paquete sea único
 */
export async function isPackageIdUnique(packageId: string): Promise<boolean> {
  const count = await prisma.packageDefinition.count({
    where: { id: packageId },
  });
  return count === 0;
}

/**
 * Crear ClientPackage de prueba asociado a un PackageDefinition
 */
export async function createTestClientPackage(options: {
  clientId: string;
  packageType: string;
  totalPrice: number;
  status?: string;
}) {
  return await prisma.clientPackage.create({
    data: {
      clientId: options.clientId,
      packageType: options.packageType,
      totalPrice: options.totalPrice,
      status: options.status ?? "Activo",
      startDate: new Date(),
    },
  });
}

/**
 * Verificar integridad histórica de precios
 * Retorna true si los paquetes existentes mantienen su precio original
 */
export async function verifyPriceIntegrity(
  packageDefId: string,
  originalPrice: number
): Promise<boolean> {
  const clientPackages = await prisma.clientPackage.findMany({
    where: { packageType: packageDefId },
  });

  return clientPackages.every((pkg) => pkg.totalPrice === originalPrice);
}

/**
 * Obtener paquetes disponibles para selector según contexto
 */
export async function getAvailablePackagesForSelector(options: {
  isCreating: boolean; // true = crear nuevo, false = editar existente
  currentPackageType?: string; // ID del paquete actual (solo al editar)
}) {
  if (options.isCreating) {
    // Al crear: solo paquetes activos
    return await prisma.packageDefinition.findMany({
      where: { status: "Activo" },
    });
  } else {
    // Al editar: activos + el paquete actual
    return await prisma.packageDefinition.findMany({
      where: {
        OR: [
          { status: "Activo" },
          { id: options.currentPackageType },
        ],
      },
    });
  }
}

/**
 * Crear cliente de prueba
 */
export async function createTestClient(options?: {
  name?: string;
  email?: string;
}) {
  return await prisma.client.create({
    data: {
      name: options?.name ?? `Test Client ${Date.now()}`,
      email: options?.email ?? `test${Date.now()}@example.com`,
      phone: "1234567890",
    },
  });
}

/**
 * Verificar que el límite de sesiones se respete
 */
export async function verifySessionLimit(
  clientPackageId: string,
  expectedLimit: number
): Promise<{ used: number; limit: number; canCreate: boolean }> {
  const clientPackage = await prisma.clientPackage.findUnique({
    where: { id: clientPackageId },
    include: {
      packageDefinition: true,
      sessions: true,
    },
  });

  if (!clientPackage) {
    throw new Error("ClientPackage not found");
  }

  const used = clientPackage.sessions.length;
  const limit = clientPackage.packageDefinition.sessions;

  return {
    used,
    limit,
    canCreate: used < limit,
  };
}
```

---

### Fixtures de Datos Sugeridos

```typescript
// fixtures/package-definitions.ts

export const FIXTURE_PACKAGES = {
  // Paquete activo estándar
  ACTIVE_STANDARD: {
    id: "FIXTURE_ACTIVE",
    name: "Paquete Activo Estándar",
    sessions: 10,
    price: 1500,
    status: "Activo" as const,
  },

  // Paquete inactivo
  INACTIVE_OLD: {
    id: "FIXTURE_INACTIVE",
    name: "Paquete Inactivo Antiguo",
    sessions: 5,
    price: 800,
    status: "Inactivo" as const,
  },

  // Paquete con límite bajo para testing
  LOW_LIMIT: {
    id: "FIXTURE_LOW",
    name: "Paquete Límite Bajo",
    sessions: 3,
    price: 500,
    status: "Activo" as const,
  },

  // Paquete para testing de integridad histórica
  PRICE_CHANGE: {
    id: "FIXTURE_PRICE",
    name: "Paquete Cambio Precio",
    sessions: 8,
    price: 1000,
    status: "Activo" as const,
  },
};
```

---

## 📚 Referencias

### Documentación del Proyecto
- **Feature Doc (Delete):** `docs/tasks/future/dynamic_packages_enhancements.md`
- **To-Do (Delete):** `docs/tasks/future/dynamic_packages_enhancements_todo.md`
- **Implementation Plan (Create/Update):** `docs/tasks/to-do/doing/dynamic_packages_implementation_plan.md`
- **Architecture Doc:** `docs/architecture/future-architecture-dynamic-packages.md`
- **Package Management Strategy:** `docs/architecture/package_management_strategy.md`

### Reglas del Proyecto
- **Arquitectura:** `.agent/rules/architecture.md`
- **Seguridad:** `.agent/rules/security.md`
- **Error Handling:** `.agent/rules/error-handling.md`
- **Schemas:** `.agent/rules/schemas.md`

### Código de Referencia
- **Patrón ActionResult:** Ver implementaciones en `src/modules/*/actions/`
- **Server Actions:** `src/modules/package-definitions/actions/`
- **Componentes UI:** `src/modules/package-definitions/components/`
- **Queries:** `src/modules/package-definitions/queries/`
- **Schemas:** `src/modules/package-definitions/schemas.ts`

### Testing
- **Playwright Docs:** https://playwright.dev/
- **Test Fixtures:** https://playwright.dev/docs/test-fixtures
- **Best Practices:** https://playwright.dev/docs/best-practices

---

## ✅ Criterios de Aceptación

### Delete Package Definition
- [ ] Un usuario ADMIN puede eliminar un paquete sin clientes asociados
- [ ] El sistema bloquea la eliminación de paquetes con clientes asociados
- [ ] Los mensajes de error son claros y descriptivos
- [ ] Los usuarios no-ADMIN no pueden eliminar paquetes
- [ ] La UI muestra estados de loading apropiados
- [ ] Los toasts de éxito/error se muestran correctamente
- [ ] La tabla se actualiza automáticamente después de eliminación

### Create Package Definition
- [ ] Un usuario ADMIN puede crear nuevos tipos de paquetes
- [ ] El sistema valida que el ID sea único
- [ ] El sistema valida el formato del ID (solo letras, números, guiones)
- [ ] El sistema valida que sesiones sea un entero positivo >= 1
- [ ] El sistema valida que precio sea un decimal positivo > 0
- [ ] Los nuevos paquetes se crean con estado "Activo" por defecto
- [ ] Los nuevos paquetes aparecen inmediatamente en selectores
- [ ] Los usuarios no-ADMIN no pueden crear paquetes

### Update Package Definition
- [ ] Un usuario ADMIN puede editar nombre, precio y descripción
- [ ] El sistema bloquea la edición de ID y número de sesiones
- [ ] Los cambios de precio NO afectan paquetes ya vendidos (integridad histórica)
- [ ] Los nuevos paquetes vendidos usan el precio actualizado
- [ ] El sistema permite cambiar el estado entre Activo e Inactivo
- [ ] Los paquetes inactivos NO aparecen al crear nuevos ClientPackages
- [ ] Los paquetes inactivos SÍ aparecen al editar ClientPackages existentes que los usan
- [ ] Los usuarios no-ADMIN no pueden editar paquetes

### Validación de Cupo Dinámico
- [ ] El sistema respeta el límite de sesiones definido en PackageDefinition
- [ ] No se pueden crear sesiones adicionales al alcanzar el límite
- [ ] El contador de sesiones muestra información precisa (ej: "3/5 sesiones")
- [ ] Los mensajes de error al alcanzar el límite son claros

### General
- [ ] Todos los tests de Playwright pasan exitosamente
- [ ] No hay regresiones en funcionalidad existente
- [ ] La UI es responsive en todos los tamaños de pantalla
- [ ] Los dialogs son accesibles con teclado
- [ ] Los mensajes de error son anunciados por lectores de pantalla

---

**Última actualización:** 2026-02-09  
**Versión:** 2.0 (Expandida con Create y Update)  
**Estado:** Guía completa para testing futuro con Playwright
