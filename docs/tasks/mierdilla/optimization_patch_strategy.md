
# ⚡ Tarea: Estrategia de Cambio a Actualizaciones Parciales (Patrón PATCH)

## 🚩 Descripción del Problema
Actualmente, nuestras acciones de actualización (como `updateClient`) funcionan de manera similar a un método **PUT**: esperan y procesan el **objeto de la entidad completo**, incluso si solo ha cambiado un campo.

Revisar `src/modules/clients/actions/update-client.ts`:
```typescript
// Schema Actual (Valida todo)
const updateClientSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1, "El nombre es requerido"),
  // ... todos los demás campos
});

// Uso Actual
// El frontend probablemente envía el estado *completo* del formulario, sin importar qué cambió.
```

Se observó específicamente que los campos opcionales (como `email`, `phone`, `notes`) manejan strings vacíos mediante `.optional().or(z.literal(""))`. Aunque es válido, enviar datos que no han cambiado es ineficiente.

## 🎯 Propuesta: Adoptar el Patrón PATCH (Actualizaciones Parciales)
Refactorizar los flujos de actualización para enviar y procesar **solo los campos modificados** ("dirty fields").

### Lógica de Implementación
1.  **Frontend**: Usar `dirtyFields` de `react-hook-form` para identificar qué cambió.
2.  **Payload**: Construir un objeto que contenga *solo* el `id` (requerido) y las propiedades modificadas.
3.  **Backend (Zod)**: Usar `.partial()` de Zod o schemas específicos para "patch" para validar solo las claves recibidas.
4.  **Base de Datos (Prisma)**: Prisma ya soporta actualizaciones parciales de forma natural (`data: { email: '...' }` solo actualiza el email).

## ⚖️ Análisis Costo-Beneficio

### ✅ Pros (Ventajas)

#### 🚀 Nivel de Aplicación
1.  **Carga de Red Reducida**: Enviar `{ id, email }` es significativamente más pequeño que enviar un objeto genérico con más de 20 campos.
2.  **Seguridad en Concurrencia**: Reduce la posibilidad de sobreescrituras accidentales si dos usuarios editan diferentes campos del mismo registro simultáneamente.
3.  **Lógica más Clara**: Manejamos explícitamente lo que *cambió*.

#### 💸 PaaS y BD Free Tier (Vercel / Neon / PlanetScale)
1.  **Ahorro de Ancho de Banda**: Crítico en entornos Serverless donde el ancho de banda puede ser un recurso medido.
2.  **Tiempo de Cómputo (Marginal)**: Parsear objetos JSON más pequeños y validar schemas más reducidos consume ligeramente menos ciclos de CPU en Serverless Functions.
3.  **Optimización de Base de Datos**: Aunque la mayoría de las BD SQL escriben la página de la fila completa, evitar la transmisión de datos sin cambios previene triggers potenciales o registros extensos en tablas de auditoría.

### ❌ Contras (Desafíos)

1.  **Complejidad en Frontend**: Debemos implementar la lógica para filtrar `dirtyFields` antes del envío.
2.  **Complejidad de Validación**:
    - Necesitamos schemas dinámicos. Los schemas estándar validan *todos* los campos.
    - *Solución*: `baseSchema.partial().parse(data)`
3.  **Campos Dependientes**: Algunas validaciones dependen de otros campos (ej. "La fecha de fin debe ser posterior a la de inicio"). Las actualizaciones parciales requieren un manejo cuidadoso de las reglas de validación cruzada (podría ser necesario obtener los datos existentes para validar el contexto).

## 📝 Plan de Acción y Tareas

### 1. Auditoría de Schemas
- [ ] Verificar que `email`, `phone`, `notes` y otros campos opcionales estén correctamente tipados en todos los schemas.
- [ ] Asegurar que `.optional().or(z.literal(""))` se use de forma consistente, o estandarizar a `.nullable()` donde sea apropiado para la BD.

### 2. Prototipo (Módulo de Clientes)
- [ ] Modificar `updateClient` para aceptar `Partial<ClientSchema> & { id: string }`.
- [ ] Actualizar el formulario de cliente en el Frontend para enviar solo los valores modificados.

### 3. Expansión
- [ ] Aplicar a `Users`, `Packages`, `Sessions` si el prototipo demuestra ser beneficioso.
