
# 🏗️ Tarea: Estrategia de Unificación de Tipos y Nomenclatura

## 🚩 Descripción del Problema
Hemos identificado una inconsistencia en las convenciones de nomenclatura entre la capa de Base de Datos (Prisma) y la capa de Aplicación (Schemas de Zod, datos del formulario).

- **Base de Datos (Prisma)**: Usa **Inglés** (ej. `pathology`).
- **Aplicación (Zod/Formularios)**: Usa **Español** (ej. `patologia`).

Esto obliga a realizar un mapeo manual en las Server Actions, lo que aumenta el riesgo de errores y hace que el código sea menos legible y mantenible.

### 🔍 Ejemplo Concreto
En `src/modules/clients/actions/update-client.ts`:

```typescript
// Schema de Zod (Español)
const updateClientSchema = z.object({
  // ...
  patologia: z.string().min(1, "La patología es requerida"),
  // ...
});

// Llamada a Prisma (Requiere mapeo)
const client = await prisma.client.update({
  where: { id },
  data: {
    // ...
    pathology: patologia, // ❌ El mapeo manual es necesario aquí
    // ...
  },
});
```

## 🎯 Estrategia y Objetivo
El objetivo es **estandarizar el tipado estricto** y las convenciones de nomenclatura en todo el proyecto.

**Regla a Aplicar:**
1.  **Código Interno (BD, Claves de Zod, Props)**: Debe estar en **Inglés**.
2.  **UI/Mensajes de Validación**: Se mantienen en **Español**.

**Resultado Deseado:**
```typescript
// Schema de Zod (Claves en Inglés)
const updateClientSchema = z.object({
  pathology: z.string().min(1, "La patología es requerida"), // ✅ La clave corresponde a la BD
});

// Llamada a Prisma (Uso directo/Spread)
const client = await prisma.client.update({
  where: { id },
  data: {
    ...result.data // ✅ No se requiere mapeo manual para campos directos
  },
});
```

## 📝 Lista de Tareas y Plan de Implementación

### 🚀 Acción Inmediata: Módulo de Clientes
- [ ] Refactorizar `createClientSchema` y `updateClientSchema` para usar `pathology` en lugar de `patologia`.
- [ ] Actualizar las acciones `createClient` y `updateClient` para eliminar el mapeo manual `pathology: patologia`.
- [ ] Actualizar los formularios del Front-end (nombres en `react-hook-form`) para que coincidan con las nuevas claves en inglés.

### 📋 Checklist Global (Otros Módulos)
Aplicar esta inspección a otros módulos para asegurar la consistencia.

- [ ] **Módulo de Usuarios**
    - [ ] Revisar correspondencia de nombres BD vs Zod (ej. `role`, `name`, `email`).
- [ ] **Módulo de Paquetes**
    - [ ] Revisar nombres BD vs Zod.
- [ ] **Módulo de Sesiones**
    - [ ] Revisar nombres BD vs Zod.
- [ ] **Módulo de Pagos**
    - [ ] Revisar nombres BD vs Zod.

## ⚠️ Consideraciones
- Al renombrar claves en los schemas de Zod, asegurarse de que los **valores por defecto** en los formularios de React también se actualicen.
- Las interfaces de TypeScript para los componentes del Frontend podrían necesitar actualizaciones si dependen de los tipos inferidos de Zod.
