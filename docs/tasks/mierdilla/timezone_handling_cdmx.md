# Manejo de Zona Horaria (CDMX vs Servidor UTC)

## Contexto Actual
Desde octubre de 2022, **México eliminó el Horario de Verano**, estableciendo zonas horarias fijas. Para la Ciudad de México (Centro-CAF Acámbaro), la zona horaria es **permanentemente UTC-6** todo el año.

Esto simplifica el cálculo local (no hay cambios de reloj), pero introduce una **diferencia constante de 6 horas** con respecto a la mayoría de servidores en la nube (incluyendo Vercel Pro/Hobby), que operan en **UTC (Tiempo Universal Coordinado)**.

## El Problema del "Mañana Prematuro" (UX Risk)

La diferencia de 6 horas crea una ventana crítica diaria entre las **6:00 PM y las 11:59 PM (hora local)**.

Durante estas horas:
- **Localmente (CDMX)**: Seguimos en el "Día X" (ej. 6 de enero).
- **Servidor (UTC)**: Ya es el "Día X+1" (ej. 7 de enero, de 00:00 a 05:59 AM).

### Impacto en la Experiencia de Usuario (UX)

Si no gestionamos esta diferencia explícitamente, ocurren errores graves de percepción de datos:

1.  **Gráficos y Reportes ("Fugas al Futuro")**
    *   Un pago recibido a las 8:00 PM del lunes se guarda en la DB como martes a las 02:00 AM.
    *   Al agrupar datos por "día" simple (UTC), este pago aparecerá en la barra o columna del **martes**, aunque el usuario jure que lo cobró el lunes.
    *   **Consecuencia**: Descuadre en cortes de caja del día.

2.  **Filtros de "Hoy"**
    *   Si un usuario filtra "Ventas de Hoy" a las 9:00 PM, y el sistema busca `NOW()` (UTC), podría estar buscando en el rango del día siguiente, devolviendo 0 resultados o resultados incorrectos.

3.  **Cierre de Mes**
    *   Pagos hechos el 31 de enero a las 7:00 PM (CDMX) tendrían fecha de 1 de febrero (UTC).
    *   **Consecuencia**: Esos ingresos no contarían para la meta de enero, sino para febrero, afectando comisiones y contabilidad.

## Estrategia de Solución en el Proyecto

Para mitigar estos riesgos en **Centro-CAF Acámbaro**, implementamos las siguientes reglas Documentadas y en Código:

### 1. Almacenamiento Estándar (DB)
*   **Regla**: Todo `DateTime` en la base de datos (Prisma/Postgres) se guarda en **UTC puro**.
*   **Por qué**: Mantiene la consistencia universal y evita problemas si alguna vez se migra de servidor o región.

### 2. Proyección de Consultas (Reporting/Charts)
Cuando agrupamos datos para analíticas (`get-analytics-data.ts`), **no podemos** simplemente cortar el string de fecha UTC.
*   **Incorrecto**: `TO_CHAR(paymentDate, 'YYYY-MM-DD')` -> Toma el día UTC (ej. "2026-01-07").
*   **Correcto (Sesiones)**: `TO_CHAR(sessionDate AT TIME ZONE 'UTC' AT TIME ZONE 'America/Mexico_City', 'YYYY-MM-DD')` -> Proyecta a hora local antes de extraer el día.

### 3. Delimitación Estricta de Rangos (Fix Reciente)
Para consultas de rango (ej. "Últimos 7 días"), calculamos los límites usando la hora local pero los convertimos a **Time stamps UTC absolutos**.

*   **Helper**: `getCDMXDailyRange()` y `getUTCEndOfDayFromLocalStart()`.
*   **Lógica**: 
    - "Fin de Hoy Local" = 23:59:59 CDMX.
    - Convertido a UTC = 05:59:59 del día siguiente.
    - **Ajuste para Pagos**: Como los pagos son fechas puras en UX, forzamos el corte en el fin de día local pero interpretado para evitar que la query "salte" al día UTC siguiente innecesariamente.

Ejemplo del fix en `getChartDataAction`:
```typescript
// Si hoy es Lunes 6 Enero 18:00 CDMX (Martes 7 Enero 00:00 UTC)
// Queremos ver datos HASTA el 6 Enero (inclusive), no del 7.

const paymentEndDate = getUTCEndOfDayFromLocalStart(todayStart) 
// Resultado: 2026-01-06T23:59:59.999Z (Forzado)
// Esto asegura que la query SQL filtre: paymentDate <= '2026-01-06 23:59...'
// Evitando traer datos que UTC considera "Mañana".
```

## Resumen para Desarrolladores

1.  **Nunca** confiar en `new Date()` sin contexto en el servidor logico de negocio.
2.  **Siempre** usar los helpers de `src/shared/utils/date-helpers.ts` (`getCDMXDailyRange`, `parseLocalDay`).
3.  **En SQL Raw**: Recordar hacer casting `AT TIME ZONE 'America/Mexico_City'` antes de agrupar por día/mes.
4.  **En UI**: Usar formateadores que respeten la zona horaria del usuario (o forzar CDMX si la app es local).
