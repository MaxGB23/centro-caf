# 🧪 Plan de Implementación: Patrón PATCH en Módulo Clientes

Este documento detalla los pasos para realizar la prueba piloto de la estrategia de "Actualizaciones Parciales" (PATCH) en el módulo de Clientes.

**Objetivo:** Modificar el flujo de actualización de clientes para enviar y procesar solo los campos que han sido modificados, reduciendo el payload y mejorando la seguridad en concurrencia.

## 📋 Lista de Tareas (To-Do)

### 1. Definición de Contratos (Schemas)
Refactorizar `src/modules/clients/schemas.ts` para soportar validación parcial.

- [x] **Crear Schema PATCH**: Definir un nuevo schema (o adaptar el existente) para la acción de actualización.
  - Debe requerir obligatoriamente el `id`.
  - El resto de campos deben ser opcionales (`.partial()`), pero manteniendo sus validaciones individuales si están presentes.
  ```typescript
  // Ejemplo conceptual
  export const patchClientActionSchema = createClientFormSchema.partial().extend({
    id: z.string().uuid(),
  });
  ```

### 2. Backend (Server Action)
Actualizar `src/modules/clients/actions/update-client.ts` para manejar datos parciales.

- [x] **Actualizar Firma de la Función**: Cambiar el tipo de entrada para usar el nuevo schema parcial.
- [x] **Validación**: Usar `safeParse` con el nuevo schema.
- [x] **Persistencia**:
  - Prisma maneja `undefined` ignorando el campo, por lo que pasar el objeto parcial directamente a `data` debería funcionar (siempre que los nombres de campos coincidan 1:1 con la BD).
  - *Nota*: Verificar si hay campos que requieren transformación (ej. `undefined` vs `null` para opcionales).

### 3. Frontend (Componente UI)
Modificar `src/modules/clients/components/update-client-dialog.tsx` (o el componente/form correspondiente).

- [x] **Capturar Dirty Fields**: Usar la propiedad `dirtyFields` del `formState` de `react-hook-form`.
  ```typescript
  const { formState: { dirtyFields } } = form;
  ```
- [x] **Filtrar Payload**: Construir el objeto a enviar dinámicamente.
  - Iterar sobre los valores del formulario.
  - Incluir solo aquellos cuyas claves existan en `dirtyFields`.
  - **Importante**: Siempre incluir el `id`.
- [x] **Enviar Datos**: Llamar a la Server Action con el payload optimizado.

### 4. Verificación y Pruebas

- [ ] **Prueba de Payload**: Inspeccionar la red (Network tab) o logs para confirmar que el objeto enviado solo contiene `{ id, ...camposModificados }`.
- [ ] **Prueba de Persistencia**: Verificar que los cambios se reflejan en la base de datos.
- [ ] **Prueba de "No-Regresión"**: Intentar borrar un campo obligatorio (si el UI lo permite) y asegurar que Zod valida correctamente el campo presente (aunque sea parcial, si se envía, debe ser válido).
- [ ] **Prueba de Concurrencia (Opcional/Mental)**: Confirmar que editar el campo A en una sesión y campo B en otra no genera conflictos de sobreescritura completa.

## 📝 Notas Adicionales
- Si funciona correctamente y el impacto en la complejidad del código es manejable, se procederá a replicar este patrón en los módulos de `Users` y `Packages`.
