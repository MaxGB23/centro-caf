# 🏁 Guía de Inicialización y Mejores Prácticas

Este documento resume las lecciones aprendidas y las estrategias recomendadas al iniciar un nuevo proyecto o módulo dentro de la arquitectura "Funko".

## 🆔 1. Gestión de Identificadores (UUID vs AI)

**Estrategia:** Siempre usar **UUID** (`uuid()`).

- **Por qué:** Los IDs autoincrementales (AI) son altamente predecibles. Esto facilita ataques de fuerza bruta o que se modifique accidentalmente un registro erróneo desde el frontend si un usuario intenta adivinar una URL (ej: `/clientes/1` -> `/clientes/2`).
- **Seguridad:** Los UUIDs proporcionan una capa de seguridad por oscuridad al ser identificadores únicos globales y difíciles de adivinar.

## 🏗️ 2. Manejo de Enums: Prisma vs. Zod

### ¿Cuándo evitar Enums en Prisma?
Si el estado o las opciones de un campo son propensos a cambiar frecuentemente, es mejor usar `String` en el modelo de Prisma y validar con un `z.enum` en Zod.

- **Ventajas de usar Strings:**
  - Evitas migraciones complejas de base de datos (`ALTER TYPE`).
  - Menor riesgo de alterar datos en producción por cambios en el esquema.
  - Flexibilidad total en los Schemas de Zod para definir los valores permitidos.

**Ejemplo con Zod:**
```typescript
export const paymentMethodEnum = z.enum(["Efectivo", "Transferencia", "Otro"]);
export type PaymentMethod = z.infer<typeof paymentMethodEnum>;

export const createPaymentFormSchema = z.object({
  method: paymentMethodEnum,
});
```

### ¿Cuándo usar Enums en Prisma?
Para roles o estados críticos que raramente cambian (ej: `Role { Viewer, Admin, Editor }`). Esto aporta una capa extra de integridad referencial a nivel de base de datos.

### El Costo de Migrar Enums
Migrar de un Enum a un String en Prisma puede ser doloroso si ya hay datos. Ejemplo de una migración manual necesaria:

```sql
-- AlterTable: Cambiar tipo a TEXT usando casting
ALTER TABLE "client_packages" ALTER COLUMN "packageType" TYPE TEXT USING "packageType"::text;

-- DropEnum: Eliminar el tipo previo
DROP TYPE "PackageType";
```

## 📈 3. Evolución del Modelo y Datos Legacy

**Estrategia para nuevas columnas:** 
Cuando se añade una columna extra a un modelo existente, añadir un `default` permite que los registros viejos se pueblen automáticamente, facilitando su manejo como "registros legacy" sin romper la aplicación.

## ⚠️ 4. Lecciones de Rendimiento y Arquitectura

### Flexibilidad vs. Constantes
Evita depender excesivamente de archivos de constantes para lógica de negocio (como costos o nombres de paquetes). Esto limita la capacidad del administrador para realizar ajustes sin un nuevo deploy.
- **Referencia:** [Contexto del Sistema de Paquetes](./context.md)

### Planificación de Índices
Para tablas con alto volumen de registros (ej: `SessionRecord`), el rendimiento de búsqueda se degrada rápidamente sin índices adecuados.
- **Problema:** Validar disponibilidad de fechas en una tabla con miles de registros diarios.
- **Referencia:** [Estrategia de Indexación](./indexing-strategy.md)


El mayor problema salió ya que usaba constantes y no habia flexibilidad para manejar paquetes que no estaban en la constante. Leer ./context.md

Otro problema que se notó es que la tabla sessionsRecord tiene al día múltiples registros, lo que a la larga se vuelve un problema de rendimiento para buscar registros que contengan ciertos filtros, como que la fecha no esté ya agendada por otro cliente. Leer ./indexing-strategy.md





