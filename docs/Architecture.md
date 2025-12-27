# Arquitectura del Proyecto y Propuesta de Refactorización

Este documento detalla el análisis del estado actual y propone arquitecturas modernas, escalables y mantenibles para el proyecto, alineadas con las mejores prácticas de Next.js (App Router), TypeScript y Server Actions.

## 1. Diagnóstico Actual

El proyecto sigue una estructura **funcional (horizontal)** típica de Next.js:
- `src/app`: Rutas y páginas.
- `src/components`: Componentes visuales mezclados con lógicos.
- `src/server/actions`: Mutaciones de datos.
- `src/server/queries`: Lectura de datos.

**Desafíos comunes con esta estructura al escalar:**
- **Cohesión Baja:** El código relacionado con una "funcionalidad" (ej. Clientes) está disperso en múltiples carpetas (`app`, `components`, `server`).
- **Acoplamiento Alto:** Los componentes de UI a menudo contienen demasiada lógica de negocio.
- **Navegación Difícil:** Encontrar "dónde sucede X" requiere saltar entre muchas carpetas raíz.

---

## 2. Propuestas de Arquitectura

Para un refactor "altamente profesional, escalable y mantenible", se recomiendan dos enfoques principales. **La Opción A es la más recomendada para el ecosistema moderno de Next.js.**

### Opción A: Arquitectura Modular (Feature-Sliced / Vertical Slices)

Esta arquitectura agrupa el código por **funcionalidad (Feature)** en lugar de por **tipo técnico (Capa)**. Es la más natural para escalar equipos y funcionalidades.

#### Estructura de Directorios Propuesta

```
src/
├── app/                 # Solo Routing y Layouts globales (capa fina)
│   ├── (dashboard)/
│   │   └── clientes/
│   │       └── page.tsx # Importa Features
├── core/                # Código base agnóstico al negocio
│   ├── db/              # Configuración de Prisma/Drizzle
│   ├── ui/              # Design System (Botones, Inputs, Shadcn)
│   └── lib/             # Utils generales
├── modules/             # [CORAZÓN DE LA APP]
│   ├── clients/         # Módulo de Clientes (Todo lo de clientes aquí)
│   │   ├── components/  # UI específica de clientes (ClientDetail, ClientList)
│   │   ├── actions/     # Server Actions (createClient, updateClient)
│   │   ├── queries/     # Data Access (getClientById, getActiveClients)
│   │   ├── types/       # Definiciones de tipos y Zod schemas
│   │   └── utils/       # Lógica pura de negocio de clientes
│   ├── packages/        # Módulo de Paquetes
│   └── payments/        # Módulo de Pagos
└── shared/              # Código compartido entre módulos (hooks globales, layouts)
```

**Ventajas:**
- **Alta Cohesión:** Todo lo relacionado con "Clientes" está en una carpeta. Si borras la carpeta, borras la funcionalidad.
- **Escalabilidad:** Fácil de añadir nuevos módulos sin afectar a los existentes.
- **Mantenibilidad:** El desarrollador tiene todo el contexto necesario en un solo lugar.

### Opción B: Clean Architecture (Hexagonal adaptada)

Se centra en proteger la lógica de negocio de las herramientas externas (DB, Framework). Es excelente si la lógica de negocio es extremadamente compleja e independiente de la UI.

#### Estructura de Directorios Propuesta

```
src/
├── app/                 # Presentadores (Next.js Pages)
├── infrastructure/      # Implementaciones concretas
│   ├── db/              # Repositorios Prisma
│   ├── email/           # Servicio de Resend
│   └── auth/            # Better-auth o NextAuth
├── application/         # Casos de uso
│   ├── use-cases/
│   │   ├── CreateClientUseCase.ts
│   │   └── ProcessPaymentUseCase.ts
│   └── dtos/            # Data Transfer Objects
└── domain/              # Reglas de negocio puras (Sin dependencias externas)
    ├── entities/        # Clases/Tipos de dominio (Client, Package)
    ├── errors/          # Errores de dominio
    └── repositories/    # Interfaces de repositorios (IClientRepository)
```

**Ventajas:**
- **Independencia Total:** Puedes cambiar Prisma por Drizzle o Next.js por Remix sin tocar la lógica de negocio (`domain`).
- **Testabilidad:** Extremadamente fácil de testear unitariamente el dominio.

**Desventajas:**
- **Boilerplate:** Requiere escribir mucho código "pegamento" (mappers, interfaces).
- **Sobrecarga:** Puede ser excesivo para aplicaciones CRUD o donde Next.js está muy integrado.

---

## 3. Plan de Refactorización Recomendado (Vertical Slices)

Recomiendo adoptar la **Opción A (Vertical Slices)**, ya que ofrece el mejor equilibrio entre orden y pragmatismo para Next.js.

### Principios Clave a Implementar

1.  **Strict Data Access Layer (DAL):**
    *   Los componentes de UI **NUNCA** deben importar Prisma directamente.
    *   Solo deben llamar a `queries` (lectura) o `actions` (escritura).
    *   Centralizar todas las consultas DB en archivos `service` o `repository` dentro de cada módulo.

2.  **DTOs (Data Transfer Objects):**
    *   No devolver objetos `Date` o `Decimal` complejos crudos al cliente si no es necesario. Serializar en el servidor.
    *   Asegurar que lo que llega al Client Component es JSON-serializable puro.

3.  **Separación ServerClient:**
    *   Mantener el árbol de componentes de servidor (`.tsx` por defecto) tanto como sea posible.
    *   Empujar los límites de `"use client"` a las hojas del árbol (botones, formularios interactivos).

4.  **Validación Centralizada:**
    *   Usar `zod` para validar **todas** las entradas en los Server Actions.
    *   Compartir esquemas de validación entre Client (React Hook Form) y Server.

### Hoja de Ruta (Roadmap)

1.  **Fase 1: Reestructuración de Carpetas**
    *   Crear directorio `src/modules`.
    *   Mover `components/data-table.tsx` y lógicas relacionadas a `src/shared/components`.
    *   Crear `src/modules/clients` y migrar `create-client.ts`, `client-detail.tsx`, etc.

2.  **Fase 2: Capa de Datos (DAL)**
    *   Refactorizar `queries/client-detail.ts` para que sea una función pura reutilizable, no solo atada a una página.
    *   Desacoplar la lógica de "cálculo de estado" (adeudos, estatus) de la UI y moverla a utilidades de dominio (`src/modules/clients/domain.ts`).

3.  **Fase 3: Estandarización de UX/UI**
    *   Implementar un patrón consistente para `Dialogs`, `Toasts` y `Loading States` usando `src/core/ui`.
    *   Estandarizar el manejo de errores en Server Actions (siempre devolver `{ success: boolean, error?: string, data?: T }`).

### Ejemplo de Estructura de Archivo (Action)

```typescript
// src/modules/clients/actions/create-client.action.ts
"use server"

import { db } from "@/core/db"
import { clientSchema } from "../schemas"
import { revalidatePath } from "next/cache"

export async function createClient(input: unknown) {
  // 1. Validación
  const result = clientSchema.safeParse(input)
  if (!result.success) return { error: "Datos inválidos" }

  // 2. Autorización (Ejemplo)
  // const session = await auth()
  // if (!session) throw new Error("Unauthorized")

  // 3. Lógica de Negocio / Persistencia
  try {
    const newClient = await db.client.create({ data: result.data })
    revalidatePath("/dashboard/clientes")
    return { success: true, data: newClient }
  } catch (error) {
    // 4. Manejo de Errores centralizado
    return { error: "Error al crear cliente" }
  }
}

REGLAS:

1. modules NO importa de otros módulos,
shared NO importa de modules,
core NO importa de modules

2. REFACTOR DE ARCHIVOS EXTENSOS, UN ARCHIVO O COMPONENTE SOLO DEBE CONTENER LOGIA PROPIA, ATOMIZAR
Un archivo debe responder UNA sola pregunta:

¿Renderiza UI?

¿Transforma datos?

¿Hace una query?

¿Valida inputs?

¿Orquesta cosas?

❌ No debería hacer 3–4 de esas a la vez.

Reglas claras para atomizar (te dejo un checklist)

Si respondes “sí” a cualquiera, divide el archivo:

¿Tiene más de una responsabilidad?

¿Me cuesta encontrar qué hace?

¿Podría reutilizar una parte?

¿Supera ~150 líneas?

¿Tiene lógica + UI + fetching juntos?

📏 Reglas recomendadas de tamaño (realistas)

No seas dogmático, pero usa estas guías:

Componentes React:
👉 ideal ≤ 150 líneas
👉 warning > 200 líneas

Server Actions / Queries:
👉 ideal ≤ 80–120 líneas

Utils / helpers:
👉 ideal ≤ 50 líneas

Atomizar NO es crear 20 archivos inútiles.
Atomizar SÍ es separar por intención.



3. QUERIES MAS OPTIMIZADAS PARA FETCHING DE DATOS NECESARIOS, EN VEZ DE UN INITIAL DATA ENORME
Si es necesario, hacer uso de zustand para evitar prop drilling.
❌ Anti-pattern
getClientDetail()
→ trae cliente
→ trae paquetes
→ trae pagos
→ trae historial
→ trae cosas que no se usan

✅ Buen patrón
getClientBase()
getClientPackages()
getClientPayments()

(PROXIMAMENTE PAGINACION CON NUQS)

Queries pequeñas → fáciles de paginar

Estado en URL → compatible con RSC

Sin estados globales innecesarios

📌 Recomendación futura:

Que la paginación viva en:

modules/*/queries
modules/*/hooks


```
