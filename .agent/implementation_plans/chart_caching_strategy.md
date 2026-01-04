---
description: Documentación sobre la estrategia de caché y actualización del gráfico de analíticas
---

# Estrategia de Caché y Actualización del Gráfico de Analíticas

Este documento explica por qué el gráfico de analíticas (`ChartBarMultiple`) podía no estarse refrescando correctamente y cómo se ha solucionado el flujo de datos.

## Problema Identificado

El usuario notó que el valor de la data del gráfico no cambiaba al refrescar la página o usar los botones de "reload" en las tarjetas de estadísticas.

Esto se debía a dos factores:

1.  **Caché Independiente del Servidor (Cache Tags):**
    *   Las tarjetas de "Ganancias del Mes" usan la query `getAnalyticsBaseStats` (Tag: `analytics-base-stats`).
    *   El gráfico usa la query `getGroupedAnalyticsData` (Tag: `analytics-grouped-data`).
    *   Al hacer clic en "Refresh" en las tarjetas, solo se invalidaba la tag `analytics-base-stats`, dejando la data del gráfico servida desde el caché "stale" (viejo).

2.  **Estado Local del Componente (Client State):**
    *   El componente `<ChartBarMultiple />` inicializa su estado local `data` con la prop `initialData` solo en el **primer render** (montaje).
    *   Cuando se hacía un `router.refresh()`, el componente padre enviaba una nueva prop `initialData`, pero el componente hijo no actualizaba su estado interno porque React `useState` ignora cambios en props después de la inicialización si no hay un efecto (`useEffect`) que lo sincronice.

## Solución Implementada

### 1. Sincronización de Inalidación de Caché (Server-Side)

Se modificó la acción `revalidateAnalyticsBaseStats` para que invalide ambos conjuntos de datos, ya que están lógicamente relacionados (si actualizas las ganancias del mes, esperas ver eso reflejado en el gráfico de ganancias de 30 días).

```typescript
// src/modules/clients/actions/get-chart-data-action.ts
export async function revalidateAnalyticsBaseStats() {
  revalidateTag('analytics-base-stats', { expire: 0 })
  revalidateTag('analytics-grouped-data', { expire: 0 }) // <- Nueva línea agregada
}
```

### 2. Sincronización de Props (Client-Side)

Se agregó un `useEffect` en `ChartBarMultiple` para escuchar cambios en la prop `initialData` y actualizar el estado local. Esto asegura que cuando el `router.refresh()` traiga datos frescos del servidor, el gráfico los muestre inmediatamente.

```typescript
// src/modules/clients/components/chart-bar-multiple.tsx
React.useEffect(() => {
  if (initialData) {
      setData(initialData)
  }
}, [initialData])
```

## Optimización: Prevención de Doble Fetch

En el componente `ChartBarMultiple`, se implementó una lógica de optimización crítica dentro del `useEffect` principal de fetching para evitar solicitudes innecesarias al cargar la página.

```typescript
React.useEffect(() => {
  // Evitar re-fetching si ya tenemos los datos iniciales y estamos en el rango por defecto (30d)
  if (timeRange === "30d" && initialData && data === initialData) {
    return
  }
  
  // (...) lógica de fetch normal
}, [timeRange])
```

**Explicación de la Lógica:**

1.  **Escenario de Montaje:** Cuando la página carga por primera vez, el servidor ya ha obtenido los datos para los últimos 30 días y los pasa como `initialData`.
2.  **Inicialización de Estado:** El estado `data` se inicializa con este `initialData`. El rango de tiempo `timeRange` se inicializa en "30d".
3.  **Disparo de useEffect:** Al montar el componente, el `useEffect` que depende de `[timeRange]` se dispara inmediatamente.
4.  **El Problema:** Sin la condición de guardia (`if`), este efecto detectaría que `timeRange` es "30d" y lanzaría inmediatamente una petición redundante al servidor (`getChartDataAction(30)`), trayendo exactamente los mismos datos que ya tenemos.
5.  **La Solución:** La condición verifica:
    *   ¿Estamos en el rango por defecto ("30d")?
    *   ¿Tenemos `initialData` del servidor?
    *   ¿Nuestra `data` actual sigue siendo idéntica a `initialData` (lo que implica que es el primer render y no hemos cambiado nada)?
    Si todo es verdadero, **abortamos** la ejecución del efecto con `return`.

Esto ahorra una llamada a la API y una carga de base de datos en cada visita a la página de analíticas.

## Flujo de Datos Final

1.  Usuario hace clic en botón "Refresh" (UI).
2.  Server Action `revalidateAnalyticsBaseStats` invalida tags `analytics-base-stats` Y `analytics-grouped-data`.
3.  Cliente ejecuta `router.refresh()`.
4.  Next.js vuelve a ejecutar `AnalyticsPage` (Server Component).
5.  `getAnalyticsBaseStats` y `getChartDataAction` se re-ejecutan contra la DB (porque el caché expiró).
6.  Nuevos datos se pasan como props a `AnalyticsView` y luego a `ChartBarMultiple`.
7.  `useEffect` en `ChartBarMultiple` detecta la nueva prop y actualiza el gráfico.
