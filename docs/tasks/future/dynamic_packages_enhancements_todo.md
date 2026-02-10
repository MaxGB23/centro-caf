# 📋 TO-DO: Eliminación Segura de Definiciones de Paquetes

**Feature:** Dynamic Packages Enhancements - Safe Deletion  
**Prioridad:** Media  
**Documento de referencia:** `dynamic_packages_enhancements.md`

---

## 🎯 Objetivo General

Implementar funcionalidad de eliminación segura para `PackageDefinition` que:
- ✅ Permita eliminar definiciones NO asociadas a clientes
- 🚫 Bloquee eliminación de definiciones en uso
- 💬 Informe claramente al usuario sobre restricciones

---

## 📝 Checklist de Implementación

### 1️⃣ Backend - Server Action

**Archivo:** `src/modules/package-definitions/actions/delete-package-definition.ts`

- [x] Crear server action `deletePackageDefinition(packageId: string)`
- [x] Implementar validación de sesión con `validateSession()`
- [x] Verificar permisos de usuario (solo ADMIN puede eliminar)
- [x] Consultar `prisma.clientPackage.count()` para verificar uso
- [x] Si `usageCount > 0`:
  - [x] Retornar `ActionResult` con `success: false`
  - [x] Incluir mensaje descriptivo con número de clientes afectados
  - [x] Incluir metadata: `{ inUse: true, affectedClients: usageCount }`
- [x] Si `usageCount === 0`:
  - [x] Ejecutar `prisma.packageDefinition.delete()`
  - [x] Invalidar cache con `revalidateTag("package-definitions")`
  - [x] Retornar `ActionResult` con `success: true`
- [x] Implementar manejo de errores dentro de try-catch
- [x] Seguir patrón `ActionResult<void>` del proyecto

**Referencia de reglas:**
- `rules/security.md` - Validación de permisos
- `rules/error-handling.md` - Manejo de errores en Server Actions
- `rules/architecture.md` - Patrón ActionResult

---

### 2️⃣ Frontend - UI Components

#### Dialog de Confirmación

**Archivo:** `src/modules/package-definitions/components/delete-package-def-dialog.tsx`

- [x] Crear componente `DeletePackageDefDialog`
- [x] Props: `packageDef: PackageDefinitionRow`, `onSuccess?: () => void`
- [x] Usar `AlertDialog` de shadcn/ui (Se usó Dialog con estilos destructivos por consistencia)
- [x] Mostrar información del paquete a eliminar (nombre, precio, sesiones)
- [x] Implementar estado de loading durante la operación
- [x] Llamar a `deletePackageDefinition` server action
- [x] Manejar respuesta:
  - [x] Si `success === true`: Mostrar toast de éxito y cerrar dialog
  - [x] Si `success === false && inUse === true`: Mostrar dialog de bloqueo
  - [x] Si error genérico: Mostrar toast de error
- [x] Implementar botones: "Cancelar" y "Eliminar" (destructivo)

#### Dialog de Bloqueo

**Archivo:** `src/modules/package-definitions/components/package-in-use-dialog.tsx`

- [x] Crear componente `PackageInUseDialog`
- [x] Props: `affectedClients: number`, `packageName: string`, `open: boolean`, `onOpenChange: (open: boolean) => void`
- [x] Usar `AlertDialog` de shadcn/ui (Se usó Dialog por consistencia)
- [x] Mostrar mensaje claro de por qué no se puede eliminar
- [x] Incluir número de clientes afectados
- [x] Sugerir alternativas:
  - Cambiar estado a "Inactivo"
  - Contactar administrador
- [x] Botón único: "Entendido" para cerrar

#### Integración en Tabla

**Archivo:** `src/modules/package-definitions/components/packages-def-table.tsx` (o similar)

- [x] Agregar columna de acciones si no existe
- [x] Incluir botón de eliminar (ícono de basura)
- [x] Integrar `DeletePackageDefDialog` en la fila
- [x] Asegurar que solo usuarios ADMIN vean el botón
- [x] Aplicar estilos consistentes con el resto de la tabla

---

### 3️⃣ Tipos y Schemas

**Archivo:** `src/modules/package-definitions/types.ts`

- [x] Verificar que `PackageDefinitionRow` incluya todos los campos necesarios
- [x] Agregar tipo para respuesta de eliminación si es necesario

**Archivo:** `src/modules/package-definitions/schemas.ts`

- [x] Crear schema de validación para `deletePackageDefinition` si aplica
- [x] Seguir patrón de schemas del proyecto

---

### 4️⃣ Seguridad y Validación

- [x] Verificar que solo usuarios con rol `ADMIN` puedan eliminar
- [x] Implementar guard de permisos en el server action
- [x] Validar que `packageId` sea un UUID válido
- [x] Prevenir eliminación de paquetes del sistema (si aplica)
- [x] Asegurar que la relación `ClientPackage.packageType -> PackageDefinition.id` esté protegida en Prisma (Protegida vía lógica de negocio)

**Referencia:** `rules/security.md`

---

### 5️⃣ Testing Manual (Pre-Playwright)

- [ ] **Caso 1:** Eliminar paquete de prueba sin clientes asociados
  - Verificar que se elimine correctamente
  - Verificar toast de éxito
  - Verificar que desaparezca de la tabla
- [ ] **Caso 2:** Intentar eliminar paquete con clientes asociados
  - Verificar que se bloquee la eliminación
  - Verificar que se muestre dialog de bloqueo con número correcto de clientes
  - Verificar que el paquete NO se elimine
- [ ] **Caso 3:** Cancelar eliminación
  - Verificar que el dialog se cierre sin cambios
- [ ] **Caso 4:** Usuario sin permisos (no ADMIN)
  - Verificar que no vea el botón de eliminar
  - Verificar que el server action rechace la petición si se intenta directamente

---

