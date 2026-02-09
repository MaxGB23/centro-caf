# Explicación del Doble Scroll Y en Detalle de Cliente

Este documento detalla la causa técnica del "doble scroll" vertical que aparece en la vista de detalle de cliente, especialmente visible en la pestaña de Historial.

## Descripción del Problema
Al navegar a la vista de detalle de un cliente (`/clientes/[id]`), aparecen dos barras de desplazamiento vertical paralelas en la parte derecha de la pantalla. Esto dificulta la navegación y crea una experiencia de usuario inconsistente. El problema se acentúa en la pestaña "Historial" debido a que su contenido (tablas de pagos y sesiones) suele ser más extenso.

## Causa Técnica

El problema es una redundancia de contenedores de scroll (scroll containers) anidados:

1.  **Contenedor Global (`SidebarInset`)**:
    En el layout principal (`src/app/(dashboard)/layout.tsx`), se utiliza el componente `SidebarInset` que, por definición en `src/core/ui/sidebar.tsx`, tiene la clase `overflow-auto`. Este contenedor es el encargado de manejar el scroll de toda la página, incluyendo el `SiteHeader`.

2.  **Contenedor Local (`ClientDetailView`)**:
    En `src/modules/clients/components/client-detail-view.tsx`, el componente raíz tiene las siguientes clases:
    ```tsx
    <div className="flex flex-col h-full">
      <main className="flex-1 overflow-auto p-6 pt-4">
        {/* Contenido */}
      </main>
    </div>
    ```
    - `h-full`: Obliga al componente a intentar ocupar el 100% de la altura de su padre.
    - `overflow-auto`: Crea un nuevo contexto de scroll interno.

3.  **Conflicto de Alturas**:
    Como `SidebarInset` contiene tanto el `SiteHeader` (altura fija) como el `ClientDetailView` (altura `h-full` = 100vh aproximadamente), la altura total dentro de `SidebarInset` es `header + 100vh`, lo cual **siempre** excede la altura de la ventana. Esto activa el primer scroll (el de `SidebarInset`).
    Al mismo tiempo, si el contenido de las pestañas (especialmente Historial) es largo, se activa el segundo scroll (el interno de `main`).

## ¿Por qué sucede más en el Historial?
En las pestañas "Información" o "Paquetes", es posible que el contenido no sea lo suficientemente largo para activar el scroll interno, por lo que el usuario solo nota el scroll externo o ninguno. Sin embargo, en "Historial", al haber dos tablas extensas (`PaymentsList` y `SessionsList`), el contenido excede casi siempre la altura asignada, activando ambos scrolls simultáneamente.

## Solución Recomendada
La solución consiste en eliminar la gestión de scroll local en `ClientDetailView` para permitir que el contenedor global (`SidebarInset`) maneje un único scroll unificado para toda la página, manteniendo la consistencia con otras vistas de la aplicación (como la de Analíticas).

**Cambios sugeridos:**
- Eliminar `h-full` del `div` raíz en `ClientDetailView`.
- Eliminar `flex-1` y `overflow-auto` del elemento `main` interno.
- Cambiar el elemento `main` por un simple `div` (ya que ya estamos dentro de un `main` proporcionado por `SidebarInset`, evitando anidamiento de etiquetas semánticas `main`).
