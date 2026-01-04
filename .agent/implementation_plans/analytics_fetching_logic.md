---
description: Documentación sobre la lógica de fetching y caché para las analíticas históricas
---

# Lógica de Fetching y Caché para Analíticas Históricas

Este documento detalla el comportamiento implementado para obtener y almacenar en caché las ganancias históricas totales en el componente `AnalyticsView`.

## Comportamiento de Fetching

### Fetching perezoso (Lazy Fetching)
Los datos históricos **no** se obtienen al cargar la página inicialmente.
- El estado `historicalEarnings` se inicializa como `null`.
- La UI muestra un botón "Calcular" en lugar del valor numérico.
- La función fetchHistorical solo se ejecuta cuando el usuario hace clic en el botón "Calcular" o en el botón de "Refresh" (si ya se habían cargado datos previamente).

Esto confirma que el cálculo costoso (`prisma.payment.aggregate` sobre toda la tabla sin filtros de fecha) no se realiza hasta que es explícitamente solicitado.

```typescript
// src/modules/clients/components/analytics-view.tsx

// Estado inicial nulo
const [historicalEarnings, setHistoricalEarnings] = useState<number | null>(null);

// Función que dispara la llamada al servidor
const fetchHistorical = async () => {
  setLoadingHistorical(true);
  try {
    const data = await getHistoricalAnalyticsAction(); // Llamada al Server Action
    setHistoricalEarnings(data.historicalEarnings);
  } catch (error) {
    console.error("Error fetching historical analytics:", error);
  } finally {
    setLoadingHistorical(false);
  }
};
```

## Estrategia de Caché

### Duración del Caché (TTL)
Una vez que los datos son solicitados por primera vez, el resultado se almacena en el "Data Cache" de Next.js por **12 horas**.

- **Función Query:** `getHistoricalAnalytics`
- **Método:** `unstable_cache`
- **Revalidate:** `43200` segundos (12 horas)
- **Tags:** `['analytics-historical']`

```typescript
// src/modules/clients/queries/get-analytics-data.ts

export const getHistoricalAnalytics = unstable_cache(
  async () => {
    // ... cálculo costoso ...
  },
  ['analytics-historical'],
  { revalidate: 43200, tags: ['analytics-historical'] } // 43200s = 12 horas
);
```

Si otro usuario (o el mismo) solicita los datos históricos dentro de esa ventana de 12 horas, Next.js servirá el valor calculado previamente sin tocar la base de datos.

## Revalidación Manual (Refresh)

Se ha implementado un mecanismo para forzar la actualización de estos datos, ignorando el caché existente.

- **Acción:** `revalidateHistoricalAnalytics`
- **Método:** `revalidateTag` con `{ expire: 0 }`
- **Comportamiento:** Marca el caché como expirado inmediatamente. La siguiente llamada a `getHistoricalAnalytics` (que ocurre inmediatamente después en `handleRefreshHist`) forzará un nuevo cálculo en la base de datos y actualizará el caché.

```typescript
// src/modules/clients/actions/get-chart-data-action.ts
export async function revalidateHistoricalAnalytics() {
  revalidateTag('analytics-historical', { expire: 0 })
}
```

```typescript
// src/modules/clients/components/analytics-view.tsx
const handleRefreshHist = () => {
    startTransitionHist(async () => {
      await revalidateHistoricalAnalytics(); // Invalida caché
      await fetchHistorical();               // Vuelve a pedir (fetches fresh data)
    });
  };
```

## Conclusión

El sistema funciona correctamente según lo especificado:
1.  **No fetch inicial:** La query pesada no corre en el render inicial.
2.  **Fetch on demand:** Corre solo al hacer clic.
3.  **Caché agresivo:** Se guarda por 12 horas para evitar carga en la DB.
4.  **Escape hatch:** El botón de refresh permite romper el caché si es necesario.
