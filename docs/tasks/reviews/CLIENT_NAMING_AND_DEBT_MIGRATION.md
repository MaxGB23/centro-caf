# Migración de Naming y Lógica de Adeudo Global (Módulo Clientes)

Este documento resume la refactorización realizada en enero de 2026 para unificar las convenciones de nombre al inglés y mejorar la precisión financiera del sistema.

## 🎯 Objetivos
1.  **Unificación de Naming**: Migrar todas las propiedades del esquema de Clientes de español a inglés para alinearse con el modelo de datos de Prisma y los estándares del proyecto.
2.  **Adeudo Global Real**: Implementar una lógica que sume el adeudo de **todos** los paquetes (históricos y activos) en lugar de solo el actual.
3.  **Mejora de UX**: Optimizar la visualización de la tabla de clientes para reflejar estos cambios de forma clara y estética.

## 🔄 Mapeo de Campos (Schemas & Queries)

| Campo Anterior (ES) | Campo Nuevo (EN) | Notas |
| :--- | :--- | :--- |
| `nombre` | `name` | |
| `edad` | `age` | |
| `paqueteActivo` | `activePackage` | |
| `sesiones` | `sessionsDisplay` | Formato "completadas / totales" |
| `estatusCliente` | `clientStatus` | |
| `estatusPaquete` | `packageStatus` | |
| `adeudo` | `totalDebt` | Ahora es global, no solo por paquete |
| `siguienteSesion` | `nextSession` | |

## 🧮 Nueva Lógica de Adeudo Total
Se creó una función centralizada en `src/shared/utils/package-utils.ts`:

```typescript
export function calculateClientTotalDebt(packages: ClientPackage[]) {
  return packages.reduce((totalDebt, pkg) => {
    const debt = calculatePackageDebt(pkg.totalPrice, pkg.payments);
    return totalDebt + debt;
  }, 0);
}
```

**Impacto:**
- **Antes**: Si un cliente terminaba un paquete con deuda y abría uno nuevo, el dashboard mostraba "$0" si el nuevo estaba pagado.
- **Ahora**: El dashboard suma todas las cuentas pendientes comerciales del cliente.

## 🎨 Mejoras en la Interfaz (UI/UX)

### 1. Columnas de la Tabla (`clients-columns.tsx`)
Se implementó una separación entre el `id` lógico y el `accessorKey` de datos:
- **`accessorKey`**: En inglés (usado por el código).
- **`id`**: En español camelCase (usado para referencias programáticas estables como `getColumn`).
- **`header`**: En español legible (usado para la UI/Selectores).

### 2. Formato de Moneda Compacto
Se creó `formatCurrencyCompact` en `src/shared/utils/format.ts` para ocultar los decimales `.00` en la tabla de clientes, logrando una vista más limpia:
- **Ejemplo**: `$1,500.00` → `$1,500`

### 3. Semántica Visual de Deuda
La columna de adeudo ahora utiliza colores semánticos basados en el dinero real:
- **Rojo + Grande (`text-lg`)**: Si hay deuda (`> 0`). Prioridad máxima de cobro.
- **Azul**: Si hay saldo a favor (`< 0`).
- **Muted ("Al corriente")**: Si el saldo es `$0` y no hay paquete activo.
- **Azul suave ("Pagado")**: Si el saldo es `$0` y hay un paquete activo.


## ☁️ Impacto en DB y PaaS (Free Tier)
Se ha validado que traer el **historial completo de paquetes** para calcular el adeudo **NO** representa un riesgo para los límites de la capa gratuita, debido a:

1.  **Protección por Paginación**: La query principal (`getDashboardClientsBase`) utiliza `take: pageSize` (default 6). La base de datos solo procesa y devuelve datos para estos 6 clientes por request.
2.  **Eficiencia en Fetching**: Prisma realiza una única consulta optimizada (o muy pocas) usando `include`. No hay problemas de N+1 queries.
3.  **Cómputo en App Server**: La suma de deudas (`.reduce()`) se realiza en el servidor de aplicación (Node.js/Edge), no en la base de datos. Esto ahorra CPU de base de datos, que suele ser el recurso más limitado en planes gratuitos.
4.  **Volumen de Datos**: Pasar de traer 1 paquete a traer ~5-10 paquetes históricos por cliente (para solo 6 clientes visible) es un aumento insignificante en ancho de banda y memoria.

## 📂 Archivos Afectados
- `src/modules/clients/schemas.ts` (Zod Schema)
- `src/modules/clients/queries/dashboard/` (Queries del Dashboard)
- `src/modules/clients/queries/details/` (Queries de Detalles)
- `src/modules/clients/components/tables/` (Componentes de Tabla)
- `src/shared/utils/package-utils.ts` (Lógica de Negocio)
- `src/shared/utils/format.ts` (Utilidades de Formato)

---
**Nota**: El build del proyecto fue verificado exitosamente tras estos cambios.
