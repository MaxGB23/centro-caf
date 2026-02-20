# 🗺️ Plan Maestro: Sistema de Gestión de Citas y Disponibilidad

Este documento consolida la estrategia acordada para implementar la gestión de citas, sirviendo como fuente de verdad para la creación de tareas (To-Do).

## 🎯 Objetivo General
Blindar la operación contra errores de agendamiento (Double Booking) y proporcionar herramientas visuales de disponibilidad a la secretaria, **sin alterar el flujo de trabajo actual** que ya ha sido validado como eficiente.

---

## 🚀 Fases de Implementación

### Fase 1: Protección Invisible (Backend)
**Objetivo:** Impedir terminantemente que se creen dos sesiones activas (`Pendiente` o `Asistida`) en el mismo horario, independientemente de dónde provenga la petición.
*   **Prioridad:** Crítica (Inmediata).
*   **Impacto Visual:** Nulo (solo mensajes de error si hay conflicto).
*   **Contexto Técnico:** Modificación de Server Actions existentes para incluir validación de concurrencia.

### Fase 2: Visor de Disponibilidad (Frontend)
**Objetivo:** Permitir a la secretaria visualizar rápidamente los huecos libres en una vista de calendario semanal/diaria, eliminando la necesidad de "adivinar" horarios.
*   **Prioridad:** Alta.
*   **Funcionalidad:** Solo lectura. Visualización de bloques ocupados vs. libres.
*   **Ruta:** Nueva página `/agenda` (o accesible desde menú global).

### Fase 3: Agendamiento Rápido (Deep Linking)
**Objetivo:** Conectar el visor de agenda con el flujo de creación de sesiones existente, agilizando la captura de datos sin duplicar lógica de negocio.
*   **Prioridad:** Media (Mejora de UX).
*   **Mecanismo:** Al hacer clic en un hueco libre en `/agenda`, redirigir al perfil del cliente (`ClientSummary`) pre-llenando fecha y hora mediante URL params.

### Fase 4: Sincronización Externa (Opcional/Futura)
**Objetivo:** Dar visibilidad móvil al terapeuta mediante un feed `.ics`.
*   **Prioridad:** Baja (Opcional).
*   **Mecanismo:** Generación de endpoint `.ics` para suscripción en Google Calendar (One-Way Sync).

---

## 📚 Referencias y Contexto (Lectura Obligatoria)

Para ejecutar correctamente este plan, el desarrollador debe consultar los siguientes documentos técnicos generados durante el análisis:

| Documento | Descripción / Valor |
| :--- | :--- |
| **[`decision-final-citas.md`](./decision-final-citas.md)** | **Estrategia Core.** Explica por qué se eligió el enfoque de "Menor Resistencia" y define los límites del alcance. |
| **[`sessionRecords.md`](../sessionRecords.md)** | **Lógica de Negocio Actual.** Detalla cómo funcionan hoy las sesiones, los estados (`Asistida` vs `Pendiente`) y el consumo de créditos. |
| **[`fase2-agendamiento-rapido.md`](./fase2-agendamiento-rapido.md)** | **Especificación Técnica Fase 3.** Guía detallada sobre cómo implementar el "Deep Linking" y la recepción de parámetros en `ClientSummary`. |
| **[`revision-critica-citas.md`](./revision-critica-citas.md)** | **Riesgos Detectados.** Lectura vital para evitar errores comunes (ej. datos históricos, manejo de paquetes, estados de cancelación). |
| **[`analisis-implementacion-citas.md`](./analisis-implementacion-citas.md)** | **Background.** Análisis de alternativas (Cal.com vs Custom) y justificación de decisiones técnicas. |

---

## ✅ Definición de "Done" (Éxito)

1.  **Backend:** Es técnicamente imposible crear un conflicto de horario mediante `createSession` o `updateSession`.
2.  **Frontend:** Existe una ruta `/agenda` que muestra fielmente la ocupación real basada en `SessionRecords`.
3.  **UX:** El personal puede identificar un hueco libre en < 5 segundos y proceder a agendar manteniendo el contexto del cliente.
4.  **Estabilidad:** No se ha introducido ninguna regresión en el manejo de paquetes ni saldos.
