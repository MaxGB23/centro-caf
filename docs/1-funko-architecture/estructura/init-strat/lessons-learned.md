# 🧠 Lecciones Aprendidas de Arquitectura: Guía para Futuros Proyectos

Este documento es un análisis post-mortem de la arquitectura actual del proyecto Centro CAF. Su objetivo es identificar debilidades estructurales y proponer soluciones robustas para ser aplicadas desde el día 0 en futuros desarrollos.

## 🔎 Análisis de Debilidades (Schema Actual)

Basado en la revisión del `schema.prisma` actual, se detectan los siguientes puntos de dolor:

### 1. Dependencia Excesiva de Enums
**Estado Actual:**
```prisma
enum Position { Propietario, Fisioterapeuta, ... }
enum PaymentType { Efectivo, Transferencia, ... }
```
**Problema:**
- **Rigidez:** Agregar "Tarjeta de Crédito" o un nuevo cargo requiere una migración de base de datos (`ALTER TYPE`).
- **Riesgo:** Si un negocio evoluciona, el código no debería romperse. Los Enums en DB acoplan la lógica de negocio a la estructura de almacenamiento.

**Solución Recomendada:**
- Usar `String` en la base de datos.
- Manejar la validación de opciones estrictas en la capa de aplicación (Zod Schemas).
- Si las opciones son dinámicas (ej: Categorías de productos), crear una tabla de catálogo (`Catalog`, `Category`).

### 2. Tablas Transaccionales Sin Índices Temporales
**Estado Actual:**
`SessionRecord` y `Appointment` son tablas de crecimiento rápido (diario).
**Problema:**
- Falta de índices en campos de fecha (`sessionDate`, `startTime`).
- Consultas como "Dame las citas de hoy" o "Valida si hay hueco a las 10am" se volverán exponencialmente lentas (O(N)).

**Solución Recomendada:**
- Identificar desde el diseño qué tablas acumularán histórico.
- Añadir `@@index([campoFecha])` preventivamente.

### 3. Falta de Auditoría (Soft Deletes / User Tracking)
**Estado Actual:**
Los modelos usan `onDelete: Cascade`.
**Problema:**
- Si se borra un cliente por error, se borra todo su historial clínico y financiero.
- No hay rastro de *quién* creó o modificó un paquete o sesión.

**Solución Recomendada:**
- Implementar patrón **Soft Delete**: `deletedAt DateTime?`.
- Añadir campos de auditoría: `createdBy String`, `updatedBy String`.

### 4. Flujos de Analíticas y Pagos Pesados
**Estado Actual:**
Las analíticas (`get-chart-data.ts`) realizan agregaciones (`_sum`, `_count`) directamente sobre las tablas `Payment` y `SessionRecord` sin ninguna tabla intermedia de resumen.
**Problema:**
- **Escalabilidad:** A medida que crezcan los registros, sumar miles de filas en cada carga del dashboard será insosteniblemente lento y costoso.
- **Cacheo Complejo:** Se depende de `unstable_cache` con revalidaciones largas (16h, 1 semana) para mitigar el impacto, lo que da datos "viejos".

**Solución Recomendada (Materialized Views o Tablas Resumen):**
- Crear una tabla `DailyAnalytics` que se alimente vía un cron job nocturno o triggers.
- Columnas: `date`, `totalEarnings`, `totalSessions`, `newClients`.
- El dashboard solo lee de esta tabla (365 filas al año) en lugar de sumar 50,000 pagos.

---

## 🛠️ Estrategias de Implementación

### 1. Estrategia de Paquetes Dinámicos ("Configurable Products")

Para evitar hardcodear costos y reglas, trata los paquetes como "Productos Configurables".

**Diseño de DB Sugerido:**
```prisma
model ProductDefinition {
  id          String   @id @default(uuid()) // UUID interno
  code        String   @unique              // Código visible (S10, PROMO_2025)
  name        String
  basePrice   Decimal                       // Decimal es mejor para dinero que Float/Int
  rules       Json?                         // { "sessions": 10, "validityDays": 30 }
  isActive    Boolean  @default(true)
  
  // Relacion inversa
  soldPackages ClientPackage[]
}
```

**Ventajas:**
- El campo `rules` (JSON) permite flexibilidad futura (ej: paquetes por tiempo en lugar de sesiones) sin cambiar el schema.
- El administrador gestiona precios y códigos desde la UI.

### 2. Estrategia de Indexación Inteligente

No esperes a tener problemas de rendimiento. Aplica esta regla mental antes de crear el primer modelo:

> *"¿Este modelo crecerá más de 100 registros al mes? ¿Se buscará por fecha o estado?"*

Si la respuesta es SÍ:
1.  Indexa la clave foránea (`playerId`, `clientId`).
2.  Indexa la fecha relevante (`createdAt`, `scheduledAt`).
3.  Indexa el estado si es un filtro común en dashboards (`status`).

---

## 🚀 Resumen: Tu Checklist para el Nuevo Proyecto

1.  **IDs:** Todo es `UUID`. Nada de Auto-Increment.
2.  **Enums:** Solo para cosas estáticas del sistema (ej: Roles de SuperAdmin). Todo lo demás (Métodos de pago, Estados de flujo) es `String` o Tabla Catálogo.
3.  **Dinero:** Usa `Decimal` o guarda centavos en `Int`. Nunca `Float`.
4.  **Fechas:** Si vas a filtrar por fecha, ponle un `@@index`.
5.  **Seguridad de Datos:** `deletedAt` en lugar de borrar filas físicas, especialmente para datos financieros o clínicos.
6.  **Configuración:** Si el cliente te dice "esto cuesta X hoy", asume que mañana costará Y. Crea tablas de configuración (`Settings`, `ProductDefinitions`) desde el inicio.
7.  **Data Warehouse Lite:** Si vas a tener dashboards financieros, no calcules totales en tiempo real forever. Planea una tabla de `DailyStats` desde el inicio.

Léete esto antes de escribir la primera línea de `schema.prisma`. Te ahorrará horas de refactorización y estrés en producción.
