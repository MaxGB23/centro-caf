# Análisis de Estructura de Tipos y Schemas por Módulo

Este documento analiza la arquitectura actual de tipos y schemas en los diferentes módulos del sistema, identificando patrones, inconsistencias y recomendaciones.

Fecha: 01 de Febrero, 2026.

---

## 🔍 Estado Actual (Hallazgos)

El sistema presenta **dos patrones principales** para manejar los tipos de datos que consume la UI (Tablas/Listas):

### Patrón A: "DTO en Schema" (Clients, Users, Package Definitions)
El tipo que usa la UI se define directamente en `schemas.ts`, ya sea inferido de un Zod Schema o definido manualmente.

| Módulo | Tipo UI | Fuente | Ubicación | Observación |
| :--- | :--- | :--- | :--- | :--- |
| **Clients** | `Client` | `z.infer<clientSchema>` | `schemas.ts` | Incluye campos calculados (`totalDebt`, `activePackage`) que no están en DB. |
| **Users** | `UserData` | Manual `type` definition | `schemas.ts` | Disociado de un Zod Schema específico de validación. |
| **PackageDef** | `PackageDef` | `z.infer<packageDefSchema>` | `schemas.ts` | Refleja casi 1:1 la entidad DB. |

### Patrón B: "Row Type Dedicado" (Packages, Payments, Sessions)
El tipo que usa la UI se define en un archivo `types.ts` local dentro de la carpeta de componentes de tabla (`components/tables/types.ts`).

| Módulo | Tipo UI | Fuente | Ubicación | Observación |
| :--- | :--- | :--- | :--- | :--- |
| **Packages** | `PackageRow` | Manual `type` | `tables/types.ts` | Contiene muchos campos calculados (`paid`, `debt`). |
| **Payments** | `PaymentRow` | Manual `type` | `tables/types.ts` | Aplana relaciones (`packageType`). |
| **Sessions** | `SessionRow` | Manual `type` | `tables/types.ts` | Simplifica fechas y relaciones. |

---

## ⚖️ Análisis Comparativo

### Pros y Contras del Patrón A (Types en Schema)
*   ✅ **Centralización**: Un solo lugar para buscar definiciones (`schemas.ts`).
*   ✅ **Reutilización**: Fácil de importar en cualquier parte del módulo.
*   ⚠️ **Contaminación**: Mezcla validación de formularios (Zod) con contratos de datos de lectura (Read Models).

### Pros y Contras del Patrón B (Types Dedicados)
*   ✅ **Especialización**: El `TypeRow` está diseñado *exactamente* para lo que la tabla necesita mostrar.
*   ✅ **Desacoplamiento UI**: Permite cambiar la UI (columnas) sin tocar `schemas.ts`.
*   ✅ **Sin Ciclos**: Evita dependencias circulares `columns` <-> `actions`.
*   ⚠️ **Dispersión**: Los tipos están repartidos entre `schemas.ts` y `tables/types.ts`.

---

## 💡 Recomendaciones

### 1. ¿Debemos Unificar?
**No es estrictamente necesario migrar todo hoy**, pero sí adoptar una regla mental para nuevos desarrollos. La diversidad actual responde a la complejidad de la data:

*   **Entidades Simples (CRUD)**: `Users`, `PackageDefinitions` funcionan bien con el Patrón A.
*   **Entidades Complejas (Dashboards/Reportes)**: `Clients`, `Packages`, `Payments` requieren datos calculados, aplanados y procesados. El Patrón B es superior aquí.

### 2. Estandarización Futura (Propuesta)

Si tuviéramos que refactorizar, el ideal sería mover los **Read Models (Tipos de Lectura)** fuera de `schemas.ts` hacia una capa de dominio o tipos compartidos, por ejemplo `src/modules/{module}/types.ts` (a nivel raíz del módulo), separando:

*   `schemas.ts`: **Validación** (Zod) para escritura (Forms, Actions).
*   `types.ts`: **Contratos** (TypeScript) para lectura (UI, DTOs).

**Estrategia Inmediata:**
1.  Mantener **Patrón B** para `Packages`, `Payments`, `Sessions`. Es robusto y evita ciclos.
2.  Mantener **Patrón A** para `Users`, `PackageDefinitions`. Es simple y pragmático.
3.  **Caso Especial `Clients`**: Aunque sus tipos viven en `schemas.ts`, conceptualmente es un "Read Model" complejo. Podría beneficiarse de moverse a `types.ts` en el futuro si crece más, pero por ahora es funcional.

### 3. Naming Convention
Para evitar confusión, recomendamos:
*   Si el tipo es solo para una tabla: Suffix `Row` (ej. `PackageRow`, `PaymentRow`).
*   Si el tipo es la entidad general del módulo: Sin suffix (ej. `Client`, `UserData`).

---

## ✅ Resumen de Acción
No se requieren cambios masivos de código. La estructura actual es válida y justifica sus diferencias basada en la complejidad de los datos (Simple Entity vs. Calculated View).
