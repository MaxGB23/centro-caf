# 📝 Convenciones de Naming (Módulos y UI)

Este documento resume el estándar de nomenclatura adoptado para mantener la consistencia entre los esquemas de validación, las Server Actions y la interfaz de usuario.

---

### 1. Esquemas (Zod) - `schemas.ts`
Definen el "contrato" de datos y las reglas de validación del módulo. Se ubican en la raíz de cada módulo para ser accesibles tanto por componentes como por acciones.

- **Variables:** `create[Entity]FormSchema` / `update[Entity]FormSchema`
  - *Ejemplo:* `createClientFormSchema`, `updatePackageFormSchema`.
  - **Racional:** Los requisitos de validación suelen variar entre crear (campos obligatorios) y editar (algunos campos pueden ser opcionales o de solo lectura).
- **Tipos (Typescript):** `Create[Entity]FormValues` / `Update[Entity]FormValues`
  - *Ejemplo:* `CreateClientFormValues`, `UpdateUserFormValues`.
  - **Racional:** `FormValues` indica que el tipo representa el estado crudo del formulario (inputs). Se diferencia de los modelos de base de datos o DTOs.

---

### 2. Server Actions - `actions/*.ts`
Manejan la lógica de negocio y la persistencia en el servidor.

- **Archivos:** `create-[entity].ts` / `update-[entity].ts` / `delete-[entity].ts`
- **Funciones:** `create[Entity]`, `update[Entity]`
  - *Ejemplo:* `createClient`, `updateSession`.
  - **Racional:** Verbos CRUD directos que facilitan su uso desde los componentes. Atómicos y fáciles de rastrear.
- **Action Schemas (Privados):** `create[Entity]ActionSchema`
  - *Racional:* Se definen dentro del archivo de la acción (no se exportan). Extienden el esquema del formulario para incluir campos que el servidor necesita pero el usuario no edita directamente (como `clientId` o IDs de relación).

---

### 3. Componentes de Diálogo (UI) - `components/dialogs/*.tsx`
La capa de presentación donde el usuario interactúa.

- **Archivos:** `create-[entity]-dialog.tsx` / `edit-[entity]-dialog.tsx`
  - *Ejemplo:* `create-client-dialog.tsx`, `edit-package-dialog.tsx`.
  - **Racional:** Se prefiere **"Edit"** para la UI porque describe la acción desde la perspectiva del usuario. Es más corto y visualmente se agrupa mejor con `create`.
- **Variable de Formulario:** `const form = useForm(...)`
  - **Racional:** Dado que el componente ya tiene contexto (ej: `EditClientDialog`), llamar al hook simplemente `form` reduce el ruido visual y hace el código más genérico y mantenible.

---

### 4. Ciclo de Vida de los Datos (Flow)

1. **Frontend (`edit-user-dialog.tsx`)**: Define un `form` tipado con `UpdateUserFormValues`.
2. **Submit**: El componente envía los `values` (datos editables).
3. **Action (`update-user.ts`)**: Recibe los `values` y los combina con IDs ocultos o de contexto. Valida todo mediante su esquema interno (Action Schema).
4. **Respuesta**: La acción retorna un objeto `{ success: true }` o un error mapeado.