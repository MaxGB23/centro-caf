# 🧠 Estrategia de Gestión de Sesiones: Asistencia, Cancelaciones y Reagendamiento

Este documento refina la estrategia para la gestión de sesiones, centrándose en simplificar el flujo común, prevenir errores y dar utilidad real al estado "Cancelada".

## 1. Acción Rápida: "Marcar Asistencia"
Como se definió previamente, esta acción es **atómica y exclusiva** para cambiar el estado a "Asistida".

- **Comportamiento**:
  - Input: `sessionId`.
  - Acción DB: `UPDATE session SET status = 'Asistida' WHERE id = ...`
  - No toca fechas ni otros campos (el botón "Editar" se mantiene para correcciones completas).
- **Validación de Negocio**:
  - Idealmente, al marcar asistencia, se verifica si era la última sesión del paquete para tal vez desencadenar una alerta de "Paquete Terminado".

## 2. Regla de Negocio: "Solo una Sesión Pendiente"
Para evitar un calendario caos donde un cliente tiene 5 citas futuras programadas (lo cual es raro en este modelo de negocio de paquetes), se propone una restricción.

- **Propuesta**: Un cliente activo solo puede tener **UNA** sesión con estado `Pendiente` a la vez por paquete.
- **Implementación**:
  - En `create-session` action: Antes de crear, buscar si existe `session.customerId = X AND status = 'Pendiente'`.
  - Si existe: Retornar error *"El cliente ya tiene una sesión pendiente programada para el [Fecha]. Complétala o reagéndala antes de crear una nueva."*
- **Beneficio**: Mantiene el flujo ordenado y lineal.

## 3. Redefiniendo "Cancelada" y "Reagendar"
El problema actual es que "Cancelada" consume una sesión del paquete pero no aporta valor si el cliente simplemente no pudo ir y quiere moverla.

### Análisis del Problema
- Si un cliente tiene 10 sesiones y cancela 1, le quedan 9. ¿Es justo?
  - **Política Estricta**: Sí, perdió la sesión por no avisar. (El modelo actual soporta esto).
  - **Política Flexible**: No, solo se mueve de día. (El modelo actual obliga a 'Editar' la fecha, perdiendo el rastro de que hubo un cambio).

### Nueva Funcionalidad: "Reagendar" (Reschedule)
En lugar de "Cancelar" y crear otra, o "Editar" la fecha sigilosamente, introducimos la acción explícita **Reagendar**.

- **Acción UI**: Botón "Reagendar" en el dropdown de sesiones pendientes.
- **Flujo**:
  1.  Abre un mini-dialog (o usa el de editar simplificado) pidiendo **solo** la nueva Fecha y Hora.
  2.  **Opción A (Simple - Recomendada)**: Actualiza la fecha de la sesión existente. Mantiene el ID. Es técnicamente un "Update Date", pero semánticamente es "Mover Cita".
  3.  **Opción B (Auditable)**: Marca la sesión actual como "Cancelada (Sin penalización)" (estado interno o flag) y crea una nueva sesión "Pendiente" en la nueva fecha. *Desventaja: Consume IDs y ensucia el historial visual si no se filtra.*

### ¿Qué hacer con el estado "Cancelada"?
Para que tenga utilidad, debe significar **"Sesión perdida / Penalización"**.

- **Definición**: Una sesión "Cancelada" es aquella que **se cobra** (resta del paquete) pero **no se impartió**.
- **Caso de Uso**: El cliente no se presentó (No Show) y la política del centro es cobrarla.
- **Visualización**: En el historial, debe verse claramente distinta (quizás gris oscuro o rojo tachado) para indicar "Intento fallido".

### Propuesta de Cambios en UI (Sessions List)
Dropdown de Acciones para una sesión `Pendiente`:
1.  ✅ **Marcar Asistencia** (Acción rápida, sin modal).
2.  📅 **Reagendar** (Abre modal solo fecha/hora). *Reemplaza la necesidad de usar "Editar" para cambiar fechas.*
3.  🚫 **Cancelar (Penalización)** (Confirmación: "¿Seguro? Esto descontará la sesión del paquete").
4.  ✏️ **Editar Detalles** (El modal completo actual, para corregir errores de dedo).

## 📝 Plan de Acción Actualizado

1.  **Refinar "Marcar Asistencia"**: Implementar server action simple.
2.  **Validación "Unica Pendiente"**: Añadir check en `create-session`.
3.  **Botón "Reagendar"**: Implementar acción que solo pide fecha/hora y actualiza la sesión existente (es más limpio que cancelar+crear).
4.  **Clarificar "Cancelar"**: Añadir tooltip o alerta indicando que esto descuenta la sesión definitivamente.
