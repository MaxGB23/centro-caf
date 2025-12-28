# 🔍 REPORTE: Causas del Stale Rendering por searchParams

## 📋 HALLAZGO PRINCIPAL

Se detectó una inconsistencia crítica en la configuración de `nuqs` (URL state management) entre los diferentes componentes que manejan el estado de la URL.

### La Diferencia Técnica:
- **`search` y `status`**: Estaban configurados explícitamente con `{ shallow: false }` en `SearchFilter.tsx`.
- **`page` y `pageSize`**: No tenían esta configuración en `DataTable.tsx`, heredando el valor por defecto de nuqs (`shallow: true`).

---

## 🔍 ANÁLISIS DEL BUG

### 1. ¿Qué es `shallow: true`? (El problema)
En Next.js, una navegación "shallow" (superficial) actualiza la URL en el navegador **sin disparar una re-ejecución de los Server Components**.
- Es ideal para sincronizar estado UI local con la URL.
- **ES FATAL** para Server Side Pagination / Filtering, ya que el servidor nunca se entera de que debe re-ejecutar el fetch con los nuevos parámetros.

### 2. Comparativa de Implementación

#### ✅ search / status (Funcionaban)
En `src/shared/components/data-table/components/search-filter.tsx`:
```tsx
const [search, setSearch] = useQueryState("search", {
  shallow: false, // 🎯 Esto forzaba el refresco del Server Component
  throttleMs: 500
})
const [status, setStatus] = useQueryState("status", { shallow: false })
```

#### ❌ page / pageSize (NO funcionaban)
En `src/shared/components/data-table/data-table.tsx`:
```tsx
const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1))
const [pageSize, setPageSize] = useQueryState("pageSize", parseAsInteger.withDefault(10))
// ❌ Faltaba { shallow: false }. NUQS usaba por defecto true.
```

---

## ✅ CORRECCIÓN REALIZADA

Se ha estandarizado el uso de `shallow: false` en todos los hooks que controlan parámetros de los que depende el fetching de datos.

### 1. Archivo: `src/shared/components/data-table/data-table.tsx`
Se agregaron las opciones de navegación profunda para que el servidor reciba los nuevos valores.

```tsx
const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1).withOptions({ shallow: false }))
const [pageSize, setPageSize] = useQueryState("pageSize", parseAsInteger.withDefault(10).withOptions({ shallow: false }))
```

### 2. Archivo: `src/shared/components/data-table/components/search-filter.tsx`
Se aseguró que el reseteo de página al buscar/filtrar también sea profundo.

```tsx
const [, setPage] = useQueryState("page", parseAsInteger.withOptions({ shallow: false }))
```

---

## 📊 RESULTADO DE LA VERIFICACIÓN

1. **`page` cambia**: URL se actualiza -> `shallow: false` dispara re-ejecución de RSC -> `Page` recibe nuevos `searchParams` -> `getDashboardClientsBase` fetch con nueva data -> UI se actualiza.
2. **`pageSize` cambia**: Mismo flujo -> Fetch con nuevo límite -> UI se actualiza.
3. **`search` / `status`**: Siguen funcionando correctamente.

---

## 🧠 LECCIÓN PARA EL FUTURO (Regla de Oro)

Cuando se use **Server Side Actions/Queries** basadas en URL (`searchParams`):
> **SIEMPRE** configurar los hooks de estado de URL (`nuqs`, `useQueryState`) con `shallow: false`. 

Si se deja en `true`, el componente cliente será el único que se entere del cambio, dejando al servidor (y a los fetchers de datos) atrapados en el estado anterior.
