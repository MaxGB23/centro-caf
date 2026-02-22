# Deuda Técnica y Limitaciones Conocidas: Sistema de Agenda

Este documento expone comportamientos intencionales (o "edge cases") encontrados en la implementación de la Fase 1 a Fase 3 del Sistema de Agenda (Febrero 2026). Debido a que son escenarios de baja probabilidad o aceptados por las reglas de negocio del centro, se documentan como deuda técnica tolerada para conservar la velocidad de desarrollo y uso óptimo de recursos (Free Tier).

## 1. Ocultamiento Visual de Double-Booking en el Grid (`WeeklyGrid`)

### Descripción
El componente visual de la agenda (`WeeklyGrid`) está diseñado para mostrar **1 solo bloque de cita por hora**. Si la secretaria, utilizando permisos administrativos, "fuerza" el agendamiento y crea una colisión exacta (dos clientes distintos agendados a las 11:00 AM del mismo día), la consulta a la base de datos extraerá ambas, pero la interfaz del Grid utilizará la función `getSlot()` la cual evalúa con `slots.find(...)`. 
Al usar `find()` en lugar de `filter()`, el mapa visual solo renderizará y mostrará el nombre del **primer paciente encontrado**, ocultando visualmente a los demás insertados en ese bloque.

### Razón de Aceptación
El objetivo principal del Grid es ser un localizador hiperrápido de *espacios libres*, no un CRM exhaustivo. Al ya estar el bloque marcado de color Rojo (Ocupado), cumple su propósito de "no sugerir" ese horario. Las colisiones intencionales son vistas en el perfil individual del cliente, no siendo vital que ambas aparezcan amalgamadas visualmente en el mapa general.

## 2. Baja Resolución en Control de Empalmes (Colisiones por minutos)

### Descripción
La validación de colisiones a nivel *Backend* en (`create-session.ts` y `update-session.ts`) revisa que no haya citas donde:
`sessionDate === sessionDateUTC` (Comparación estricta de fecha y hora guardada en BD).

Si un paciente aparta a las `11:00`, y la captura de otra secretaria se hace a las `11:01` o a las `11:30`, el sistema **NO arrojará advertencia de "SCHEDULE_CONFLICT"**, ya que estrictamente son `DateTimes` distintos. Ambos se guardarán con éxito de forma silenciosa. Paralelamente en el visor visual (`#1`), el sistema podría no saber dónde dibujarlos en el Grid de "Horas Exactas".

### Razón de Aceptación
1. **Flujo de Asistente de Consultorio Ocasional:** Frecuentemente, agendar en la interfaz fuerza el input tipo `time` en horas redondas o medias horas. Agendar a las `11:01` requeriría un input manual poco intuitivo que no es propio del comportamiento estándar de la administradora de salud. Se asume "Buena Fe" en la captura humana de 30 o 60 minutos.
2. **Optimizando SQL (Free Tier):** Transformar la validación backend de un `findFirst(where: sessionDate == exactDate)` (baratísimo, apoyado por el Índice `@@index([sessionDate])` creado en la Fase 1) hacia un escaneo de rangos algebraicos `sessionDate >= inicioBloque AND sessionDate <= finBloque` requiere cálculos que exigen más CPU de la Base de Datos bajo alta concurrencia. Dejar empalmes a nivel de minuto como casos no-notificables ahorra lógica compleja computacionalmente sin aportar valor a un consultorio tradicional.

---
*Nota: Si se requiere mitigar esto en el futuro, transformar `getSlot()` para iterar sobre los resultados parciales mediante `filter()` y un cálculo robusto de intervalos temporales será necesario, aunque podría degradar la UX del calendario móvil (overflow de textos en cajas rígidas).*
