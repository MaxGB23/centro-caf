# 📊 Análisis de Estrategia: Gestión de Citas y Sincronización

Este documento analiza la propuesta actual de implementación de calendario (`docs/1-funko-architecture/pendiente-leer/implementar-calendario-ui.md`) frente a la posibilidad de integrar **Cal.com** para resolver la sincronización con Google Calendar.

## 1. Diagnóstico de la Planeación Actual
La propuesta actual ("Custom Calendar") está **bien alineada** con las reglas de negocio específicas del centro:
- **Control Total**: Permite validaciones estrictas (ej. no agendar si no hay saldo en el paquete).
- **Lógica de Negocio**: Integra naturalmente el concepto de `Asistida` vs `Pendiente` vs `Cancelada` y su impacto en los créditos del paquete.
- **Simplicidad**: Evita dependencias externas para el flujo crítico de operación diaria.

**Punto Ciego Detectado**:
La planeación menciona como "Consideración Futura" la sincronización con Google Calendar. **Sin embargo, subestima la complejidad técnica de implementarla manualmente.** Una integración bidireccional (2-way sync) robusta requiere:
- Manejo de flujo OAuth2 y renovación de tokens.
- Webhooks para escuchar cambios en Google Calendar (si el terapeuta mueve una cita en su móvil).
- Resolución de conflictos (race conditions).
- Manejo de zonas horarias y DST (Daylight Saving Time).

---

## 2. Análisis de Alternativas: Custom vs. Cal.com

El dilema central es: **Lógica de Negocio (Custom)** vs. **Infraestructura de Agenda (Cal.com)**.

### Opción A: Desarrollo In-House (Plan Actual)
Construir `/citas` usando una librería ligera de UI (ej. `react-big-calendar` o CSS Grid propio) y base de datos propia.

| ✅ Ventajas | ❌ Desventajas |
| :--- | :--- |
| **Integración Perfecta**: El estado de la sesión (`Asistida`, `Pendiente`) vive junto a la cita. | **GCal Sync es Difícil**: Crear una sincronización *bidireccional* confiable puede tomar semanas de desarrollo y mantenimiento continuo. |
| **UX a Medida**: Interfaz optimizada para el administrador, no para el usuario final. | **Reinvención de la Rueda**: Tienes que construir la grilla, navegación por semanas, etc. |
| **Costos**: $0 (más allá del tiempo de desarrollo). | |

### Opción B: Integración con Cal.com (Platform/Atom)
Utilizar Cal.com como motor de backend para la agenda.

| ✅ Ventajas | ❌ Desventajas |
| :--- | :--- |
| **Sync Resuelto**: Google Calendar (y otros) funcionan "out of the box". | **Lógica Fragmentada**: ¿Quién es la fuente de verdad? ¿Cal.com o tu DB? Requiere Webhooks complejos para sincronizar estados (`BOOKING_CREATED` -> Restar crédito). |
| **Manejo de Timezones**: Solución robusta de clase mundial. | **UX de "Booking"**: Cal.com está diseñado para que *el usuario* se agende. Adaptarlo para un *panel administrativo* requiere esfuerzo o uso de su API (Atom). |
| **Infraestructura**: Te ahorras toda la lógica de disponibilidad y slots. | **Dependencia**: Si Cal.com cae o cambia su API, tu operación se detiene. Costos potenciales si se escala. |

---

## 3. Recomendación Estratégica

Considerando que el requerimiento principal es **"control manual para evitar reservas inválidas"** y que el negocio es un **Single Therapist** (un solo recurso a gestionar), mi recomendación es un **enfoque híbrido progresivo**.

### 🏆 El Camino Recomendado: "Custom Core + One-Way Sync"

No intentes construir una sincronización bidireccional completa (editar desde GCal) ni adoptes Cal.com completo (perderías control de la lógica de paquetes).

#### Fase 1: Implementar el Plan Actual (`/citas`)
Sigue adelante con la construcción de la vista `/citas` interna. Es vital que el sistema tenga su propia tabla `Appointments` o use `SessionRecords` con fecha futura como fuente de verdad.
- **¿Por qué?**: Necesitas que el sistema valide "Saldo de Paquete" *antes* de crear la cita. Cal.com no sabe de tus paquetes.

#### Fase 2: Visibilidad en Google Calendar (Suscripción ICS)
En lugar de una integración compleja, genera un **feed iCal (.ics)** dinámico desde tu aplicación.
- El terapeuta se suscribe a este link en su Google Calendar / iPhone.
- **Resultado**: El terapeuta **VE** sus citas en su celular, pero **NO PUEDE EDITARLAS** desde ahí.
- **Costo Técnico**: Muy bajo (librerías como `ical-generator`).
- **Ventaja**: Mantiene el "Control Manual" estricto que pide el cliente. Nadie mueve la agenda "por error" desde el bolsillo.

#### Fase 3 (Solo si es crítico): Bloqueo de Horarios desde GCal
Si es indispensable que el terapeuta bloquee horarios personales (ej. "Dentista") en GCal y que el sistema lo respete:
- **No uses Cal.com completo**. Usa una API de sincronización agnóstica (como **Nylas** o simplemente consulta la API de GCal "FreeBusy" periódicamente) solo para "tachar" slots en tu UI.
- Mantén la creación de citas dentro de tu sistema.

---

## 4. Política de Datos en la Sincronización con Google
Si decides sincronizar (recomendado via One-Way Sync), debes aplicar estas reglas estrictas para la privacidad:

### ¿Qué se debe sincronizar?
✅ **Fecha y Hora Exacta**: Fundamental para la operación.
✅ **Contexto Básico**: "Sesión de Fisioterapia - Paquete 10".
✅ **Identificador Corto**: Iniciales (ej. "J.P.") o Nombre de Pila solo si el calendario es estrictamente profesional.

### ¿Qué NO se debe sincronizar? (Riesgo de Privacidad)
❌ **Datos Sensibles**: Diagnósticos, notas de evolución o detalles de la patología en la descripción del evento.
❌ **Datos de Contacto**: Teléfonos o emails personales, a menos que sea vital para contacto de emergencia.

#### Ejemplo de Evento Ideal en GCal
> **Título**: Sesión Juan P. (Paquete Activo)
> **Descripción**: ID Sesión: #1234. Ver detalles en dashboard: [link]
> **Ubicación**: Consultorio 1

De esta forma, si la cuenta de Google se compromete, la información expuesta es mínima, mientras que el terapeuta mantiene la utilidad operativa de ver su agenda bloqueada.

---

## 5. Conclusión

Tu planeación actual es **correcta para el modelo de negocio**. Migrar a Cal.com solo por la sincronización con Google Calendar traería más problemas de integración (Webhooks, sincronización de estados de créditos) que soluciones.

**Ruta de acción sugerida:**
1. **Ejecutar** la planeación de `/citas` (UI propia).
2. **Descartar** Cal.com para este caso de uso (Admin-first con lógica de créditos).
3. **Implementar** un feed `.ics` para dar visibilidad al terapeuta en su móvil sin comprometer la integridad de los datos.

---

## 6. Comparativa de Complejidad Técnica

A continuación se desglosan las implicaciones técnicas de cada nivel de implementación para ayudar a dimensionar el esfuerzo.

| Nivel de Implementación | Librerías Clave Sugeridas | Estimación de Tiempo* | Complejidad | Riesgos Principales |
| :--- | :--- | :---: | :---: | :--- |
| **Paso 1: Solo `/citas` (Interno)** | `react-day-picker` (ya en uso) o `react-big-calendar`. | **1-2 Semanas** | 🟢 Baja | UI compleja de construir desde cero (Grid semanal). |
| **Paso 2: Sync Unidireccional (.ics)** | `ical-generator`. No requiere Auth/OAuth. | **+2-3 Días** | 🟢 Baja | El usuario tarda en ver cambios (Google refresca cada 12-24h). |
| **Paso 3: Sync Bidireccional (Full GCal)** | `googleapis`, `passport` (OAuth2), Webhooks. | **+4-6 Semanas** | 🔴 Alta | Manejo de Tokens, Race conditions, Timezones, Aprobación de App en Google Console. |

*\*Tiempo estimado para un desarrollador senior, incluyendo pruebas y ajustes de UI.*

### Análisis de Librerías

1.  **Frontend (Calendario UI)**:
    *   **Recomendación**: Mantener simpleza. Si solo necesitas vista diaria/semanal, un Grid CSS bien hecho es más ligero y controlable que `react-big-calendar`.
    *   Si requieres Drag & Drop complejo: `dnd-kit` (ya en el proyecto) + Grid custom.

2.  **Backend (Sync)**:
    *   Para **.ics**: `ical-generator` es el estándar. Genera un string de texto que sirves en una ruta API Route (GET). Muy fácil.
    *   Para **Google API**: Requiere configurar un proyecto en Google Cloud Platform (GCP), habilitar Calendar API, y gestionar credenciales sensibles. **Sobrecarga administrativa alta**.

### Veredicto Final
La relación **Costo/Beneficio** favorece masivamente a la combinación **Paso 1 + Paso 2**. El Paso 3 (Full Sync) multiplica la complejidad x10 sin aportar valor clínico real, solo comodidad que puede ser reemplazada por disciplina operativa.

## Complejidad