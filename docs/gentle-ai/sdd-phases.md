# Fases de SDD (Spec-Driven Development)

Este documento describe las fases disponibles en Spec-Driven Development (SDD), un enfoque estructurado para planificar y desarrollar cambios en proyectos de software. Cada fase es manejada por un sub-agente especializado y se ejecuta mediante comandos específicos.

## Fases y Comandos

1. **sdd-init**: Inicializa el contexto de SDD en un proyecto, detectando el stack y configurando el backend de persistencia.
   - Comando: `/sdd-init`

2. **sdd-explore**: Explora ideas o requerimientos antes de comprometerte con un cambio.
   - Comando: `/sdd-explore <topic>`

3. **sdd-propose**: Crea una propuesta de cambio con intención, alcance y enfoque.
   - Comando: Parte de `/sdd-new <change>` (después de explorar)

4. **sdd-spec**: Escribe especificaciones con requerimientos y escenarios (delta specs para cambios).
   - Comando: Parte de `/sdd-ff [change]` (después de proponer)

5. **sdd-design**: Crea el documento de diseño técnico con decisiones de arquitectura.
   - Comando: Parte de `/sdd-ff [change]` (después de proponer)

6. **sdd-tasks**: Desglosa el cambio en una lista de tareas de implementación.
   - Comando: Parte de `/sdd-ff [change]` (después de specs y design)

7. **sdd-apply**: Implementa las tareas, escribiendo el código real siguiendo las specs y el diseño.
   - Comando: `/sdd-apply [change]`

8. **sdd-verify**: Valida que la implementación coincida con las specs, diseño y tareas.
   - Comando: `/sdd-verify [change]`

9. **sdd-archive**: Sincroniza las specs delta con las principales y archiva el cambio completado.
   - Comando: `/sdd-archive [change]`

## Flujo de Dependencias

El flujo típico sigue este grafo de dependencias:
- proposal → specs/design → tasks → apply → verify → archive

Para continuar con la siguiente fase faltante, usa `/sdd-continue [change]`.

## Notas

- Los comandos son meta-comandos manejados por el orquestador, que delega el trabajo a sub-agentes.
- Usa `/sdd-new <change>` para iniciar un nuevo cambio (explora y propone).
- Usa `/sdd-ff [change]` para fast-forward desde proposal hasta tasks.

## Decisión sobre Modelos LLM

Dado que contamos con tokens limitados, el enfoque de SDD está diseñado para ejecutarse fase por fase, permitiendo al usuario cambiar el modelo LLM a conveniencia entre cada etapa. Esto optimiza el uso de recursos y permite seleccionar el modelo más adecuado para cada tipo de tarea (por ejemplo, un modelo más creativo para exploración y diseño, o uno más preciso para verificación).

Esta decisión asegura que el equipo pueda gestionar eficientemente los costos y la calidad de las respuestas, adaptándose a las necesidades específicas de cada fase sin comprometer el flujo de trabajo.

**Importante**: El agente no debe ejecutar fase tras fase automáticamente, a menos que el usuario lo indique explícitamente. Esto permite tener tiempo suficiente para elegir y cambiar el modelo LLM entre fases según sea necesario.