# Arquitectura del Proyecto Centro CAF Acámbaro

Este documento detalla la arquitectura actual del proyecto, la cual está diseñada bajo los principios de **Arquitectura Modular (Feature-Sliced / Vertical Slices)**. Esta estructura está específicamente optimizada para el ecosistema moderno de Next.js (App Router), TypeScript y Server Actions, garantizando una alta escalabilidad, cohesión y mantenibilidad.

## 1. Patrón Arquitectónico Base: Vertical Slices

A diferencia de una arquitectura puramente horizontal (donde todo se divide en capas técnicas como `components`, `actions`, `utils`), este proyecto agrupa el código **por funcionalidad (Feature)**. Cada módulo funcional es autocontenido y posee sus propios componentes, acciones de servidor, consultas a la base de datos y esquemas de validación.

### Estructura de Directorios Principal

```text
src/
├── app/                 # Enrutamiento (App Router), Layouts y Páginas Server-Side
├── core/                # Código base fundacional e infraestructura agnóstica al negocio
├── modules/             # [CORAZÓN DE LA APP] Feature-Slices de negocio
└── shared/              # Código compartido entre múltiples módulos o componentes transversales
```

---

## 2. Detalle de Capas y Directorios

### `src/app/` (Capa de Presentación y Enrutamiento)
Responsable única y exclusivamente del **Routing** de Next.js.
- Contiene los archivos `page.tsx`, `layout.tsx`, `error.tsx` y `not-found.tsx`.
- Actúa como presentador: importa componentes, lee datos de los `queries` de los módulos y los pasa a las vistas.
- **Regla:** Mantiene las páginas lo más limpias posibles. La lógica de UI reside en `modules/*/components` o `shared/components`.

### `src/core/` (Capa de Infraestructura y Base)
Contiene las configuraciones globales, infraestructura y elementos de diseño fundamentales que **no** dependen de ninguna lógica de negocio específica.
- `core/auth/`: Configuración y utilidades de Better Auth.
- `core/db/`: Instancia de Prisma Cliente y esquemas generados.
- `core/errors/`: Manejo centralizado de errores, códigos de error y mapeos para Server Actions.
- `core/ui/`: Sistema de diseño base (Shadcn UI). Botones, inputs, modales genéricos.
- `core/providers/`: Proveedores globales de React (Context, Theme, etc).

### `src/modules/` (Capa de Dominio y Negocio)
Es el corazón de la aplicación. Cada carpeta aquí representa una **funcionalidad (Feature) completa**.
Módulos actuales: `agenda`, `clients`, `package-definitions`, `packages`, `payments`, `sessions`, `users`.

Estructura interna típica de un módulo (ej. `src/modules/clients`):
- `actions/`: Next.js Server Actions (mutaciones: crear, actualizar, eliminar).
- `components/`: Componentes React específicos de este módulo (ej. formulario de cliente, tarjeta de detalles).
- `queries/`: Consultas a la base de datos de solo-lectura usando Prisma. Ningún componente de UI de este módulo o de `app` llama a Prisma directamente, sino a través de estos queries.
- `schemas.ts`: Definiciones de validación de Zod para las entidades y formularios del módulo.
- `utils.ts`: Funciones puras que mapean o transforman datos estrictamente para el dominio del módulo.

**Ventajas de este enfoque:**
- *Alta Cohesión:* Todo lo relacionado a "Clientes" vive en una carpeta. Si borras la carpeta, borras esa característica sin afectar el resto del sistema.
- *Testing y Mantenimiento:* El desarrollador tiene contexto total en un solo directorio.

### `src/shared/` (Capa Transversal)
Alberga elementos que son compartidos en toda la aplicación pero que sí tienen conocimiento o aplicación práctica en el negocio (a diferencia de `core` que es 100% agnóstico).
- `shared/components/`: Componentes compuestos reutilizables (layout global, tablas de datos abstractas, modales de confirmación).
- `shared/utils/`: Funciones de utilidad transversales como formateo de fechas (`date-helpers.ts`), transformadores numéricos (`format.ts`) y utilerías de paquetes compartidos.

---

## 3. Principios y Reglas Clave Implementadas

1.  **Strict Data Access Layer (DAL):**
    *   Los componentes de UI (`.tsx`) **NUNCA** importan `prisma` (`src/core/db/prisma.ts`) directamente.
    *   La lectura se delega a los archivos de la carpeta `queries/` de cada módulo.
    *   La escritura se delega puramente a los Server Actions (`actions/`) de cada módulo.

2.  **DTOs (Data Transfer Objects) y Serialización:**
    *   Para transitar datos del servidor (Queries/Actions) al cliente (Client Components), se evitan objetos complejos como `Date` o `Decimal` nativos de Prisma si no es estrictamente necesario, asegurando paso por red y persistencia JSON-serializable confiable.

3.  **Límites de Server / Client:**
    *   El árbol de componentes se fundamenta en componentes de servidor siempre que sea posible.
    *   La directiva `"use client"` se utiliza lo más bajo en el árbol funcional (en las hojas interactivas: botones, formularios con estado complejo, inputs de búsqueda reactivos).

4.  **Validación y Seguridad Centralizada:**
    *   Se utiliza `zod` (`schemas.ts` en cada módulo) para validar **absolutamente todos** los datos de entrada en Server Actions.
    *   El manejo de errores en Server Actions es uniforme; devuelven siempre una estructura de repuesta estándar basada en utilidades comunes (ej. `error-mapping.ts` o `custom-errors.ts` dentro de `src/core/errors/`).

## 4. Estándar para nuevos Feature-Slices

Al crear una nueva funcionalidad (ej. "nómina" o "inventario"), sigue este flujo:
1. Crea la carpeta `src/modules/nueva-funcionalidad`.
2. Define los tipos y validaciones en `schemas.ts`.
3. Escribe las consultas de lectura en `queries/` y las mutaciones en `actions/`.
4. Desarrolla las interfaces y fragmentos visuales en `components/`.
5. Integra todo ensamblando tu módulo en las rutas respectivas dentro de `src/app/(dashboard)/...`.

---

## 5. Mapa de Rutas y Funcionalidades
Para acompañar esta arquitectura y entender cómo los "Feature-Slices" se traducen en la experiencia real del usuario (qué pantallas existen y qué hacen), consulta el documento:

👉 **[Mapa de Rutas y Funcionalidades (Features & Routes)](./Features_and_Routes.md)**
