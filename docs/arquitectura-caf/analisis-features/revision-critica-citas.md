# 🕵️‍♂️ Revisión Crítica: Planeación de Sistema de Citas

Este documento detalla los **puntos ciegos, riesgos y ambigüedades** identificados en la propuesta original `implementar-calendario-ui.md`. El objetivo es blindar la implementación antes de escribir código.

## 1. El Conflicto de "Datos Históricos" (Legacy Data)
**El Riesgo:** La planeación asume un "inicio desde cero". Sin embargo, ya existen cientos de `SessionRecords` en la base de datos que *no* tienen una `Appointment` asociada.
**El Problema:** Al desplegar el calendario, **el pasado y las citas futuras ya creadas aparecerán vacíos** en la vista de calendario, dando la impresión de que no hubo actividad.
**Solución Recomendada:**
- **Opción A (Rápida):** Asumir que el calendario es "solo hacia el futuro".
- **Opción B (Robustez):** Crear un script de migración que genere `Appointments` retroactivos para cada `SessionRecord` existente. *Recomendado para coherencia visual.*

## 2. La Trampa del "Enlace Fuerte" con Paquetes (Package Coupling)
**El Riesgo:** La planeación sugiere vincular la cita a un paquete al momento de crearla (`Paquete asociado` en el modal).
**El Escenario de Fallo:**
1. El cliente tiene 1 crédito en el "Paquete A".
2. Agendas una cita para dentro de 2 semanas vinculada al "Paquete A".
3. El cliente viene *mañana* (urgencia) y consume ese último crédito.
4. **Resultado:** La cita de dentro de 2 semanas queda vinculada a un paquete "Terminado" o sin saldo.
**Mitigación:**
- **Validación Lazy:** La cita reserva **tiempo**, no **crédito específico**.
- El crédito se debe descontar/validar **al memento de marcar "Asistida"**, no (solo) al crear la cita. O el sistema debe ser capaz de "saltar" al siguiente paquete activo automáticamente.

## 3. Fricción UX: "Context Switch" del Cliente
**El Riesgo:** La propuesta dice: *En lugar de crear sesión directamente, redirigir a `/citas?clientId=123`*.
**El Problema:** Si estoy atendiendo a un paciente y quiero agendar su siguiente sesión "rápido":
1. Me saca de su perfil.
2. Me lleva al calendario (carga visual pesada).
3. Tengo que buscar hueco.
4. **¿Cómo vuelvo?**
**Mejora UX:**
- Implementar un **"Modal de Agenda Rápida"** dentro del perfil del cliente (o un Drawer lateral) que cargue una mini-vista de disponibilidad, en lugar de una redirección completa de página. Mantener el contexto es vital en flujo operativo.

## 4. Ambigüedad: ¿Qué es una "Cancelación"?
**El Punto Flojo:** La planeación dice "Las citas canceladas no bloquean horarios".
**La Duda:** ¿Se borran visualmente? ¿Queda un "fantasma" tachado?
**Por qué importa:** Operativamente, recepción necesita saber "Aquí había una cita y se canceló" (para detectar patrones de cancelación abusiva) vs "Aquí nunca hubo nada".
**Definición Necesaria:**
- `Estado: Cancelada` -> Visible pero visualmente distinguible (opacidad 50%, tachado).
- `Acción: Eliminar` -> Borrado físico (solo para errores de dedo).

## 5. El Problema del "No Show" (Ausencia)
**El Faltante:** La planeación contempla `Asistida` y `Cancelada`. ¿Qué pasa si el cliente simplemente no llega?
- Si la dejas como `Pendiente` eternamente, ensucia el sistema.
- Si la pones como `Cancelada`, ¿libera el cupo retroactivamente?
- Si la pones como `Asistida`, cobras pero mientes en el récord clínico.
**Recomendación:** Agregar estado **"Inasistencia" (No Show)**.
- Consume crédito (política de cancelación tardía) O No consume (buena onda), pero queda registrado que *no avisó*.

---

## 🏗️ Resumen de Ajustes al Plan

| Área | Ajuste Requerido |
| :--- | :--- |
| **Datos** | Definir estrategia de migración para sesiones existentes. |
| **Lógica** | Desacoplar la reserva de tiempo del consumo de crédito (validación en tiempo real). |
| **UX** | Evaluar un "Mini-Calendario" en el perfil del cliente para no perder contexto. |
| **Estados** | Definir explícitamente "Inasistencia" vs "Cancelación". |

Esta crítica busca asegurar que el sistema soporte la realidad operativa "sucia" del día a día, no solo el "camino feliz".
