Descripción del problema

En modo desarrollo, la aplicación muestra warnings de hidratación de React al recargar la página o durante el uso de Fast Refresh mientras se realizan cambios en el código.

El warning indica que el árbol HTML renderizado en el servidor no coincide con el árbol generado en el cliente durante la hidratación, y React advierte que dichas diferencias no serán corregidas automáticamente.

El error se manifiesta con múltiples diffs en atributos como:

- aria-labelledby="radix-_R_qatpetabmqlb_-trigger-focus-documents"
+ aria-labelledby="radix-_R_6inebnabmqlb_-trigger-focus-documents"

- id="radix-_R_qatpetabmqlb_-content-focus-documents"
+ id="radix-_R_6inebnabmqlb_-content-focus-documents"


Estas diferencias se repiten en numerosos nodos del DOM, principalmente en atributos de accesibilidad (id, aria-controls, aria-labelledby, aria-describedby) generados automáticamente.

El stack trace apunta consistentemente al layout del dashboard:

src/app/(dashboard)/layout.tsx (23:7) @ DashboardLayout
> <AppSidebar user={user} variant="inset" />

Contexto en el que ocurre

Ocurre solo en modo desarrollo

Se presenta de forma intermitente

Suele aparecer al:

refrescar la página

usar pnpm dev con Fast Refresh activo

El error desaparece al hacer un refresh completo (F5)

No se reproduce en producción

Cómo se identificó la causa

El análisis del diff mostrado por React permitió identificar que:

Las diferencias no afectan contenido ni estructura visual, sino IDs generados dinámicamente

Todos los IDs con diferencias siguen el patrón radix-_R_...

Los componentes involucrados corresponden a Radix UI primitives (DropdownMenu, Tabs, Select, Dialog, etc.)

El problema se origina en un layout SSR async que renderiza componentes cliente complejos (sidebar, header, tablas interactivas)

Esto permitió concluir que el warning se debe a una desincronización entre el render del servidor y el cliente, provocada por la regeneración no determinista de IDs de Radix durante re-renders parciales del cliente en modo desarrollo.

CONCLUSIÓN:
Razón técnica
Si desactivamos el SSR del Sidebar:

Layout Shift (Salto visual): El usuario entrará al dashboard y verá el contenido principal expandido (sin sidebar). Una fracción de segundo después, el sidebar "aparecerá" de golpe, empujando todo el contenido. Esto da una sensación de lentitud ("jankiness").
Parpadeo: Perderás la renderización inicial limpia que Next.js ofrece.

Mi recomendación
No apliques el cambio de ssr: false. Es matar moscas a cañonazos y degradar tu producto real por un inconveniente de desarrollo.

Si el warning te molesta demasiado visualmente, es mejor intentar silenciarlo con suppressHydrationWarning en el componente contenedor, pero manteniendo el renderizado del servidor.

¿Te parece bien si cerramos el issue documentando que es un "comportamiento esperado en dev por Radix UI" y continuamos con otra tarea? O si prefieres, podemos intentar el suppressHydrationWarning (es menos agresivo).