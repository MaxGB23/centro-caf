# ✅ Checklist de Verificación - Refactorización de Paquetes

## 🎯 Objetivo
Verificar que la asignación de paquetes dinámicos funciona correctamente después de la refactorización.

---

## 📋 Pasos de Verificación

### 1. Preparación
- [ ] El servidor de desarrollo está corriendo (`pnpm dev`)
- [ ] Prisma Studio está abierto (opcional, para verificar datos)
- [ ] Tienes acceso como Admin o Editor

### 2. Crear Paquete Dinámico (CRUD)

**Ubicación:** `/dashboard/administracion` → Gestión de Paquetes

- [ ] Hacer clic en "Agregar paquete"
- [ ] Llenar el formulario:
  - **ID:** `TEST_PKG_001` (o cualquier ID único)
  - **Nombre:** `Paquete de Prueba`
  - **Precio:** `1000`
  - **Activo:** ✅ Sí
- [ ] Guardar
- [ ] **Verificar:** El paquete aparece en la lista

### 3. Asignar Paquete Dinámico a Cliente

**Ubicación:** `/dashboard/cliente/[id]` → Tab "Paquetes"

- [ ] Seleccionar un cliente existente
- [ ] Hacer clic en "Agregar paquete"
- [ ] En el selector de tipo de paquete:
  - [ ] **Verificar:** Aparece "Paquete de Prueba - $1000"
  - [ ] Seleccionar "Paquete de Prueba"
  - [ ] **Verificar:** El precio se auto-completa a 1000
- [ ] Seleccionar fecha de inicio
- [ ] Hacer clic en "Guardar paquete"
- [ ] **Resultado Esperado:** 
  - ✅ Toast de éxito: "Paquete creado correctamente"
  - ✅ El paquete aparece en la tabla
  - ✅ Estado: "Activo"
  - ❌ NO debe mostrar "Datos inválidos"

### 4. Verificar Paquetes Legacy

**Ubicación:** Mismo flujo que el paso 3

- [ ] Hacer clic en "Agregar paquete"
- [ ] Seleccionar un paquete legacy (S1, S5, S10, S20)
- [ ] **Verificar:** El precio se auto-completa correctamente
- [ ] Guardar
- [ ] **Resultado Esperado:** 
  - ✅ Funciona sin errores
  - ✅ Compatibilidad mantenida

### 5. Editar Paquete Dinámico

**Ubicación:** Tab "Paquetes" → Menú de acciones (⋮)

- [ ] Seleccionar el paquete de prueba creado
- [ ] Hacer clic en "Editar paquete"
- [ ] Cambiar el tipo a otro paquete dinámico o legacy
- [ ] **Verificar:** El precio se actualiza automáticamente
- [ ] Guardar
- [ ] **Resultado Esperado:** 
  - ✅ Toast de éxito: "Paquete actualizado correctamente"
  - ✅ Los cambios se reflejan en la tabla

### 6. Prueba de Seguridad (Opcional)

**Herramienta:** DevTools → Network Tab

- [ ] Abrir DevTools
- [ ] Intentar crear un paquete
- [ ] Interceptar la request
- [ ] Modificar `packageType` a un ID inexistente (ej: `FAKE_PKG_999`)
- [ ] Enviar la request modificada
- [ ] **Resultado Esperado:**
  - ✅ Error: "El paquete seleccionado no existe o no es válido"
  - ✅ No se crea el paquete en la DB

### 7. Verificar Integridad de Datos

**Herramienta:** Prisma Studio

- [ ] Abrir tabla `client_packages`
- [ ] Buscar el paquete de prueba creado
- [ ] **Verificar:**
  - ✅ `packageType` = `TEST_PKG_001`
  - ✅ `totalPrice` = `1000`
  - ✅ `status` = `Activo`
  - ✅ Relación con cliente correcta

### 8. Verificar Display en UI

**Ubicación:** Varias pantallas

- [ ] **Tab Paquetes:** Nombre se muestra correctamente
- [ ] **Tab Historial:** Paquete aparece en timeline
- [ ] **Tab Pagos:** Al agregar pago, paquete disponible
- [ ] **Tab Sesiones:** Al agregar sesión, paquete disponible

---

## 🐛 Troubleshooting

### Problema: "Datos inválidos" al crear paquete dinámico

**Diagnóstico:**
1. Abrir consola del navegador (F12)
2. Revisar errores en Network tab
3. Verificar logs del servidor en terminal

**Posibles causas:**
- El paquete no existe en `package_definitions`
- El paquete está marcado como `isActive: false`
- Error de validación en Zod schema

**Solución:**
1. Verificar en Prisma Studio que el paquete existe
2. Verificar que `isActive = true`
3. Revisar logs del servidor para detalles

### Problema: Precio no se auto-completa

**Causa:** El `useEffect` no se está ejecutando

**Solución:**
1. Verificar que `availablePackages` se cargó correctamente
2. Revisar consola del navegador por errores
3. Verificar que `getActivePackageDefinitions()` retorna datos

### Problema: Paquetes legacy no funcionan

**Causa:** Whitelist incorrecta

**Solución:**
1. Verificar que `legacyPackages` incluye el tipo correcto
2. Revisar `src/modules/packages/actions/create-package.ts` línea ~29

---

## ✅ Criterios de Éxito

### Funcionalidad
- [x] Crear paquete dinámico funciona
- [x] Editar paquete dinámico funciona
- [x] Paquetes legacy funcionan
- [x] Validación de existencia funciona
- [x] Error handling es claro

### Seguridad
- [x] Solo Editor/Admin pueden asignar paquetes
- [x] No se pueden asignar paquetes inexistentes
- [x] Validación en servidor (no solo cliente)

### UX
- [x] Precio se auto-completa
- [x] Mensajes de error descriptivos
- [x] No hay cambios visuales inesperados
- [x] Retrocompatibilidad mantenida

---

## 📊 Resultado Final

**Estado:** ⬜ Pendiente / ✅ Aprobado / ❌ Requiere ajustes

**Notas:**
_Agregar observaciones aquí_

---

## 📞 Soporte

Si encuentras algún problema:

1. Revisar `PACKAGE_REFACTOR_DIAGNOSTICS.md` para detalles técnicos
2. Verificar logs del servidor en terminal
3. Revisar consola del navegador (F12)
4. Verificar datos en Prisma Studio

**Archivos relevantes:**
- `src/modules/packages/actions/create-package.ts`
- `src/modules/packages/actions/update-package.ts`
- `src/modules/packages/components/create-package-dialog.tsx`
- `src/modules/packages/components/edit-package-dialog.tsx`
