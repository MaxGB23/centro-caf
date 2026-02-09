# 🛠️ Plan de Correcciones: Observaciones de QA (Fase 5.3)

Este plan aborda los puntos reportados en `observaciones.md` tras el testing de la Fase 5.

## 📊 Estado General

- [x] **Fix 1:** Select vacío en Edit Package → `packageDefinitions` ahora se pasa correctamente
- [x] **Fix 2:** Fecha incorrecta → Usar `formatToUTCInputDate` en lugar de `formatToLocalInputDate`
- [x] **Fix 3:** Nombres de paquetes → Enriquecidos en queries (clients, sessions, payments)
- [x] **Fix 4:** Precio por defecto → Dinámico desde `packageDefinitions`

---

## 1. 🐛 Fix de Select "Vacío" en Editar Paquete

**Problema:** "No salen los paquetes en select".
**Causa Probable:** `EditPackageDialog` podría no estar recibiendo `availablePackages` correctamente desde `ClientDetailView` (tab "packages"), o el filtrado inicial está siendo demasiado agresivo/fallando si la data no está cargada.

**Plan de Acción:**
- [x] **Data Flow:** Verificar que `ClientDetailView` pase `packageDefinitions` al componente `ClientPackageList` (o quien renderice el dialog).
- [x] **Fallbacks:** Asegurar que si `availablePackages` es `undefined`, el select al menos muestre la opción actual del paquete (para no romper la UI).

## 2. 📅 Corrección de Fecha incorrecta (Día anterior)

**Problema:** "La fecha tiene una fecha del dia anterior".
**Diagnóstico:** Problema de zona horaria al convertir la fecha UTC de la DB a `YYYY-MM-DD` para el input `date`. Probablemente se está usando `toISOString().split('T')[0]` o similar, que en GTM-6 puede dar el día anterior si la hora es < 6am UTC.

**Plan de Acción:**
- [x] **Audit Date Helper:** Revisar `formatToLocalInputDate` en `src/shared/utils/date-helpers.ts`.
- [x] **Implementación Robusta:** Asegurar que la conversión use la zona horaria local del navegador (o CDMX explícito) en lugar de UTC puro al extraer la fecha para el input.

## 3. 🏷️ Mostrar Nombres (no IDs) en Tablas

**Problema:** Se muestran códigos como `S1` en lugar de "1 Sesión" en las tablas.
**Causa:** Se eliminó la constante `packageNames` pero no se propagó el `packageName` dinámico a las filas de las tablas.

**Estrategia:** Enriquecer los DTOs (Data Transfer Objects) en las queries, en lugar de intentar hacer lookups en el cliente (que es más complejo ahora sin consts).

**Plan de Acción:**
- [x] **Clients Table (`getDashboardClientsBase`):** 
    - Unir/Mapear el nombre del paquete activo en `activePackageName`.
    - Actualizar `clients-columns.tsx` para mostrar el nombre.
- [x] **Sessions Table (`getSessions` / `map...`):**
    - Incluir `packageName` en `SessionRow`.
    - Actualizar `sessions-columns.tsx`.
- [x] **Payments Table (`getPayments`):**
    - Incluir `packageName` en `PaymentRow`.
    - Actualizar `payments-columns.tsx`.

## 4. 💰 Precio Default Dinámico

**Problema:** El precio inicial está hardcodeado a 350 en `utils.ts`.

**Plan de Acción:**
- [ ] **Refactor `getCreatePackageDefaults`:** Actualizar la utilidad (o el componente `CreatePackageDialog`) para aceptar `availablePackages` como argumento.
- [ ] **Lógica dinámica:** 
    - Si hay paquetes disponibles, tomar el precio del primero (o el de menor precio/sesiones).
    - Si no hay paquetes, fallback a 0 o mantener input vacío.
