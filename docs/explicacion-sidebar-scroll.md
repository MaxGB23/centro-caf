# Comportamiento de Scroll Horizontal con Sidebar y Zoom

Este documento explica por qué ocurre un desplazamiento horizontal (scroll) indeseado en versiones de escritorio cuando se aplica un zoom excesivo, y por qué el contenido (incluyendo el `site-header`) parece pasar "por debajo" del sidebar.

## Descripción del Problema

Al aumentar el zoom del navegador en escritorio (sin llegar al breakpoint de móvil), se genera una barra de desplazamiento horizontal. Al hacer scroll hacia la derecha para ver el contenido oculto, el sidebar fijo permanece en su posición visual (izquierda de la pantalla), mientras que el resto del contenido (incluido el encabezado) se desplaza hacia la izquierda, cruzando y ocultándose visualmente debajo del sidebar.

## Causa Técnica

El comportamiento se debe a la arquitectura CSS híbrida utilizada por el componente `Sidebar` (basado en Shadcn UI / CSS patterns modernos):

1.  **Posicionamiento Fijo del Sidebar (`position: fixed`)**:
    El contenedor visual del sidebar (`sidebar-container`) tiene la propiedad `position: fixed`. Esto lo saca del flujo normal del documento y lo ancla a la ventana de visualización (viewport).
    ```css
    .sidebar-container {
      position: fixed;
      inset-y: 0;
      z-index: 10;
      /* ... */
    }
    ```
    *Consecuencia*: Cuando se hace scroll en el documento (`<body>` o contenedor principal), el elemento fijo **no se mueve**.

2.  **Reserva de Espacio en el Flujo (`SidebarGap`)**:
    Para que el contenido principal no se superponga al sidebar por defecto, se utiliza un elemento "fantasma" o gap (`<div data-slot="sidebar-gap" />`) que sí está en el flujo normal (position: relative/static) y tiene el mismo ancho que el sidebar.
    *Consecuencia*: Este elemento empuja al `SidebarInset` (contenido principal) hacia la derecha.

3.  **Scroll del Documento vs. Elementos Fijos**:
    Cuando hay zoom excesivo, el contenido efectivo se vuelve más ancho que el viewport visible. El navegador habilita el scroll horizontal en el contenedor raíz.
    - Al mover la barra de scroll a la derecha, **todo el flujo del documento se mueve a la izquierda**.
    - El `SidebarInset` y el `SiteHeader` (que son parte del flujo) se mueven a la izquierda.
    - El `Sidebar` **fijo** se queda anclado a la izquierda de la pantalla.
    - Dado que el Sidebar tiene un `z-index` mayor (10), el contenido que se desplaza hacia la izquierda pasa visualmente por debajo de él.

## Resumen

Esto no es un bug per se, sino una consecuencia natural de usar `position: fixed` para la navegación lateral. Los elementos fijos son relativos a la ventana, no al documento. Cuando el documento se desplaza, lo fijo permanece "flotando" encima.

### Soluciones Potenciales (Si se requiere cambiar)

Si este comportamiento es inaceptable para el caso de uso, se requeriría cambiar la estrategia de posicionamiento:

*   **Opción A (Sticky)**: Cambiar el sidebar a `position: sticky` y altura `100vh`. Esto haría que el sidebar sea parte del flujo de scroll horizontal (desaparecería por la izquierda al hacer scroll), pero requiere asegurar que sus contenedores padres tengan la altura correcta.
*   **Opción B (Overflow en Main)**: En lugar de permitir scroll en el `body`, fijar el `body` a `100vw/100vh` hidden, y manejar el scroll *dentro* del `SidebarInset`. Esto evitaría que el sidebar interactúe con el scroll del contenido principal.
