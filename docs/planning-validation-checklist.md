# 🔍 Planning Validation Checklist

**Propósito:** Evitar errores comunes al crear planeaciones, auditorías o refactors.

**Uso:** Revisar ANTES de finalizar documentos técnicos.

---

## 🎯 Regla de Oro

**SIEMPRE verifica el patrón REAL del proyecto en 3+ módulos ANTES de declarar inconsistencias.**

---

## ✅ Checklist Rápido (10 puntos)

### 1. **Patrón Real Verificado**
- [ ] Busqué en 3+ módulos: `grep -r "Pattern" src/modules/*/actions/`
- [ ] Confirmé que es inconsistencia real, no excepción válida
- [ ] Busqué documentación: `docs/architecture/`, `docs/decisions/`

### 2. **Return Types Validados**
- [ ] **DELETE** → `void` (siempre, incluso con warning)
- [ ] **CREATE** → Entity (casi siempre, excepto `createUser` por seguridad)
- [ ] **UPDATE** → Depende (entity si necesita revalidación, void si usa warning pattern)

### 3. **Uso de Data Verificado**
- [ ] Revisé si frontend usa `result.data` o solo `result.success`
- [ ] Documenté si cambio es para flexibilidad futura

### 4. **Lógica de Negocio Preservada**
- [ ] Identifiqué validaciones críticas (usageCount, warning pattern)
- [ ] Marqué explícitamente: "⚠️ CRÍTICO: NO ELIMINAR"

### 5. **Dependencias Ordenadas**
- [ ] Tasks ordenadas por dependencias (schemas → utils)
- [ ] Documenté orden de ejecución si no es obvio

### 6. **Naming Conventions**
- [ ] Verifiqué `docs/architecture/naming-id.md`
- [ ] Contexto correcto: `id` en objeto, `{entity}Id` en schema/parámetro

### 7. **Breaking Changes**
- [ ] Listé TODOS los archivos afectados
- [ ] Incluí estrategia de rollback con comandos `git`

### 8. **Estimación Realista**
- [ ] Incluí testing manual (~30 min)
- [ ] Agregué buffer 20-30%

### 9. **Documentación Sincronizada**
- [ ] Auditoría y to-do tienen mismo número de inconsistencias
- [ ] Ejemplos de código verificados

### 10. **Criterios Medibles**
- [ ] Cada criterio tiene comando verificable (`pnpm build`, `pnpm tsc`)
- [ ] Incluí escenarios de testing manual

---

## 🚨 Red Flags (DETENTE si ves esto)

| Red Flag | Acción |
|----------|--------|
| "Todos los módulos deben hacer X" | ⚠️ Verificar en 3+ módulos |
| "Este patrón es incorrecto" | ⚠️ Buscar documentación |
| "Cambiar void → Entity" | ⚠️ Verificar si frontend usa data |
| "Refactor de 10+ archivos" | ⚠️ Buscar scope más pequeño |
| "Eliminar lógica de validación" | ⚠️ Puede ser lógica crítica |

---

## 📋 Template de Auto-Validación

```markdown
## ✅ Pre-Publicación

- [ ] Patrón verificado en 3+ módulos
- [ ] Lógica de negocio preservada
- [ ] Tasks ordenadas por dependencias
- [ ] Todos los archivos afectados listados
- [ ] Testing manual incluido
- [ ] Estimación realista (~X horas)
- [ ] Auditoría y to-do sincronizados
```

---

## 🎯 Patrones del Proyecto

### Return Types de Actions

```typescript
// DELETE → void (siempre)
deleteClient: Promise<ActionResult<void>>
deletePackageDefinition: Promise<ActionResult<void>>  // ✅ Incluso con warning

// CREATE → Entity (casi siempre)
createClient: Promise<ActionResult<Client>>
createPackage: Promise<ActionResult<ClientPackage>>
createUser: Promise<ActionResult<{ userId: string }>>  // ⚠️ Excepción por seguridad

// UPDATE → Depende
updatePackage: Promise<ActionResult<ClientPackage>>  // ✅ Necesita entity para revalidación
updateUser: Promise<ActionResult<void>>  // ✅ Usa warning pattern especial
```

### Warning Pattern

**Casos válidos:**
- `updateUser` → Actualización parcial (contraseña falló)
- `deletePackageDefinition` → Bloqueo por uso (paquete en uso)

**NO cambia return type:**
```typescript
Promise<ActionResult<void>> {
  if (specialCase) {
    return { success: false, warning: {...} };  // ⚠️ Warning
  }
  return { success: true, data: undefined };  // ✅ void
}
```

---

## 📚 Referencias Rápidas

- **Naming:** `docs/architecture/naming-id.md`
- **Patrones:** Buscar en `src/modules/*/actions/`
- **Reglas:** `.agent/rules/`
- **Planeación:** `docs/tasks/future/prompt-planeacion.md`

---

## 🔄 Errores Corregidos (Historial)

**2026-02-12:**
1. ✅ Asumir que actions deben retornar entities
2. ✅ No verificar si frontend usa `result.data`
3. ✅ No preservar lógica de negocio crítica
4. ✅ Ordenar tasks por lógica vs dependencias
5. ✅ No sincronizar auditoría con to-do

---

**Última actualización:** 2026-02-12  
**Versión:** 2.0 (Condensada)
