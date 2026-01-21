1. getCDMXDailyRange — mezcla de enfoques

Se usa Intl (zona IANA) para obtener el día CDMX, pero luego se construyen fechas con offset hardcodeado -06:00.

Funciona hoy, pero es frágil ante cambios futuros o reutilización.

Opcional: construir el rango directamente en UTC a partir del día CDMX (sin offsets hardcodeados).

2. isSessionOverdue — comentario vs comportamiento

El comentario indica “CDMX aware”, pero la comparación es contra new Date() (timezone del entorno).

Opcional: alinear el comentario con el comportamiento real o convertir explícitamente ambos valores a CDMX antes de comparar.

3. Contratos implícitos en algunos helpers

getUTCEndOfDayFromLocalStart asume que el Date recibido ya representa el día correcto.

Opcional: documentar explícitamente el contrato esperado o renombrar el helper para hacerlo evidente.

4. Uso de “browser local” — riesgo de reutilización

Helpers como parseBrowserLocalMidnight dependen del timezone del usuario.

Opcional: reforzar (en comentarios o docs) que no deben usarse en server ni lógica compartida.

5. Repetición de Intl.DateTimeFormat

Se repite varias veces la creación de formatters CDMX.

Opcional: extraer un helper interno o constante común para reducir duplicación (claridad vs DRY a criterio).

6. Hardcodeo de UTC-6

parseCDMXToUTC y getCDMXDailyRange dependen de -06:00.

Alineado con la situación actual, pero:

Opcional: dejar nota técnica sobre el supuesto legal (post-DST) para evitar reutilización incorrecta en otras regiones.

7. Helpers de charts — contratos implícitos

Algunos helpers asumen que YYYY-MM-DD representa fechas “date-only” sin timezone.

Opcional: documentar explícitamente que esas funciones no deben recibir timestamps ISO.

8. Regla implícita no escrita

Se asume que:

si un helper no menciona zona → devuelve UTC

Opcional: formalizar esta regla en un README o comentario de archivo.

9. Comparaciones de fechas

Algunas comparaciones usan new Date() directamente.

Opcional: centralizar “now” (UTC vs CDMX) para evitar decisiones implícitas en helpers futuros.

10. Escalabilidad futura

El diseño está acotado a CDMX.

Opcional: dejar explícito que no es multi-timezone para evitar uso incorrecto si el producto crece.