# 📚 Funko Architecture - Índice de Documentación

Esta carpeta contiene la documentación arquitectural del proyecto Centro CAF Acámbaro.

---

## 🗂️ Estructura de Documentos

### 📁 `/estructura` - Patrones Fundamentales

| Documento | Descripción | Cuándo Consultarlo |
|:----------|:------------|:-------------------|
| **[`validation-and-data-flow.md`](./estructura/validation-and-data-flow.md)** | 🔐 **Documento Principal**: Validación con Zod y flujo de datos completo (Frontend → Server Action → Prisma) | ✅ **LEER PRIMERO** al crear módulos, schemas, o Server Actions |
| [`schemas-guide.md`](./estructura/schemas-guide.md) | 📄 Estructura y estándares para Zod Schemas (4 capas) | ⚠️ **DEPRECADO**: Ver `validation-and-data-flow.md` |
| [`server-action-data-flow.md`](./estructura/server-action-data-flow.md) | 🔄 Patrón de flujo de datos en Server Actions | ⚠️ **DEPRECADO**: Ver `validation-and-data-flow.md` |

### 📄 Documentos Raíz

| Documento | Descripción | Cuándo Consultarlo |
|:----------|:------------|:-------------------|
| [`naming-actions-frontend.md`](./naming-actions-frontend.md) | 🏷️ Convenciones de nombres para Server Actions y componentes | Al crear nuevas actions o componentes de UI |
| [`action-result-mejoras.md`](./action-result-mejoras.md) | 🔧 Mejoras propuestas para el patrón `ActionResult` | Al refactorizar manejo de errores |
| [`recomendaciones-futuras.md`](./recomendaciones-futuras.md) | 💡 Mejoras y refactorizaciones pendientes | Al planificar sprints o mejoras técnicas |

---

## 🎯 Guía Rápida: ¿Qué Documento Necesito?

### 🆕 Estoy creando un nuevo módulo
1. **LEER**: [`validation-and-data-flow.md`](./estructura/validation-and-data-flow.md)
2. Consultar: [`naming-actions-frontend.md`](./naming-actions-frontend.md)
3. Revisar: `.agent/rules/architecture.md` (reglas de estructura)

### 🔧 Estoy creando un Server Action
1. **LEER**: [`validation-and-data-flow.md`](./estructura/validation-and-data-flow.md) (sección "Patrón de Server Action")
2. Consultar: `.agent/rules/security.md` (validación y auth)
3. Consultar: `.agent/rules/error-handling.md` (manejo de errores)

### 📝 Estoy creando un Schema Zod
1. **LEER**: [`validation-and-data-flow.md`](./estructura/validation-and-data-flow.md) (sección "Arquitectura de Schemas: Las 4 Capas")
2. Consultar: `.agent/rules/schemas.md` (ubicación de schemas)

### 🎨 Estoy creando un componente de UI
1. Consultar: [`naming-actions-frontend.md`](./naming-actions-frontend.md)
2. Consultar: `.agent/rules/styling.md` (Tailwind y diseño)

### 🐛 Estoy debuggeando validación
1. **LEER**: [`validation-and-data-flow.md`](./estructura/validation-and-data-flow.md) (sección "Errores Comunes")
2. Verificar: Doble validación (Frontend + Server)
3. Verificar: Uso correcto de `z.input` vs `z.infer`

---

## 📖 Documentos Relacionados

### En `.agent/rules/`
- **`architecture.md`**: Decisiones arquitecturales, fetching, server components
- **`schemas.md`**: Ubicación y organización de schemas Zod
- **`security.md`**: Autenticación, RBAC, Server Actions seguros
- **`error-handling.md`**: Manejo de errores en UI y Server Actions
- **`dates.md`**: Manejo de fechas (UTC vs Local)
- **`analytics.md`**: Agregaciones, métricas, dashboards
- **`stack.md`**: Versiones de librerías y decisiones de stack
- **`styling.md`**: Tailwind CSS y guías de diseño

### Índice de Reglas
Ver: `.agent/rules/rules-index.md` para decidir qué regla aplicar según el contexto.

---

## 🔄 Estado de Documentos

| Estado | Significado |
|:-------|:------------|
| ✅ **Activo** | Documento vigente y actualizado |
| ⚠️ **Deprecado** | Contenido migrado a otro documento |
| 💡 **Propuesta** | Ideas pendientes de implementación |

---

## 📝 Notas para Contribuidores

1. **Antes de crear un nuevo documento**, verifica si el contenido puede agregarse a uno existente.
2. **Mantén este índice actualizado** al agregar/modificar/deprecar documentos.
3. **Usa enlaces relativos** para facilitar la navegación.
4. **Marca documentos deprecados** con ⚠️ y referencia al documento que lo reemplaza.
