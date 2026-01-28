# 📦 Estrategia de Gestión de Paquetes: Finalización y Edición

Este documento detalla la propuesta para permitir la finalización manual de paquetes y reglas sobre la edición de sus fechas.

## 1. Acción Manual: "Terminar Paquete"

**Necesidad:** Actualmente, un paquete puede quedar "Activo" indefinidamente si el cliente abandona el tratamiento o si se decide cancelar el servicio antes de consumir todas las sesiones. Falta un mecanismo explícito para cerrar el ciclo.

### Propuesta
Añadir un botón **"Terminar Paquete"** en el resumen del paquete (`client-summary.tsx`) o en el listado de paquetes.

- **Comportamiento**:
  - Cambia el `status` del `ClientPackage` a `Terminado`.
  - **Efecto Secundario**: Libera al cliente para que pueda adquirir un nuevo "Paquete Activo" (asumiendo que la regla de negocio es 1 paquete activo a la vez).
  - **Confirmación**: Debe pedir confirmación, advirtiendo si quedan sesiones pendientes ("¿Seguro? Quedan 3 sesiones sin usar. Al terminar, estas se perderán/cancelarán.").

### Casos de Uso
1.  **Abandono**: El cliente deja de venir.
2.  **Reembolso/Cancelación**: Se devuelve el dinero y se cierra el servicio.
3.  **Error Administrativo**: Se creó un paquete por error y se quiere cerrar (o borrar, aunque borrar es más drástico).

---

## 2. Edición de Fecha de Inicio (`startDate`)

**Pregunta**: ¿Debería permitirse modificar la fecha de inicio de un paquete ya creado?

**Opinión y Análisis**:
**SÍ, pero con restricciones.**

Es común cometer errores al registrar el inicio (ej. el admin lo registra hoy martes, pero el cliente empezó el lunes). Permitir la corrección es vital para la integridad de los datos históricos.

### Riesgos y Restricciones
El riesgo principal es la **incoherencia temporal**: Decir que el paquete empezó el día 10, cuando ya existen sesiones registradas (asistidas) el día 5.

### Reglas de Validación Propuestas (NO IMPLEMENTAR, YA DECIDIDO, DAR LIBERTAD AL CLIENTE DE ADMINISTRARSE COMO QUIERA)
Si se edita la `startDate`:
1.  **Validación contra Sesiones**: La nueva fecha de inicio **NO** puede ser posterior a la fecha de la **primera sesión registrada (Asistida o Pendiente)** de ese paquete.
    - *Ejemplo*: Si la sesión #1 fue el 1 de Enero, no puedo cambiar el inicio del paquete al 2 de Enero.
2.  **Validación de Pagos (Opcional)**: Idealmente, la fecha de inicio no debería ser drásticamente lejana a la fecha de pago, aunque esto es menos crítico.

### Recomendación de Implementación
- Añadir el campo `startDate` al formulario de edición de paquete.
- Implementar validación en el Backend (`update-package.ts`) que consulte `prisma.sessionRecord.findFirst` para asegurar que `newStartDate <= firstSessionDate`. (NO IMPLEMENTAR, YA DECIDIDO)
