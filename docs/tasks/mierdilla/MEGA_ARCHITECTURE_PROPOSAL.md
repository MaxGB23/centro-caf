# 🏛️ Mega Propuesta de Arquitectura Unificada

**Fecha:** 2026-01-14
**Objetivo:** Unificar patrones de Server Actions, manejo de errores y tipado en toda la aplicación.

---

## 🧐 1. Diagnóstico del Estado Actual

### A. Fragmentación del Manejo de Errores ("The God Object Error")
Se ha detectado una mezcla de responsabilidades en los archivos de gestión de errores:
1.  **`src/core/errors/error-codes.ts`**: Define constantes (`APP_ERROR_CODES`).
2.  **`src/core/auth/auth-errors.ts`**: Define mensajes y una función `mapAuthError`.
    *   🚨 **Problema**: `auth-errors.ts` conoce errores de dominio como `PACKAGE_NOT_FOUND` o `FAILED_TO_CREATE_PACKAGE`. Esto acopla el módulo de Autenticación con la lógica de negocio, creando un "God Object" difícil de mantener.

### B. Patrones de Actions Inconsistentes
*   **Users**: Usa wrappers (`adminAction`) innecesarios para validaciones simples.
*   **Clients/Packages/etc**: Usan bloques `try/catch` que capturan todo y lanzan errores genéricos (ej. `throw new Error("Error al crear el cliente")`), perdiendo la causa raíz del error (validación, DB, etc.).
*   **Retornos**: Tensión entre devolver `{ success: true }`, el objeto creado, o `void`.

### C. Uso de `any`
*   Se abusa de `any` en los bloques catch (`error: any`) y en casteos de servicios (`data.role as any`). Esto elimina la seguridad de tipos que ofrece TypeScript.

---

## 📐 2. La Propuesta ("The Universal Standard")

### Patrón de Diseño para Server Actions
Cada Server Action debe seguir estrictamente esta estructura:

1.  **Validación de Entrada**: Zod (`safeParse`).
2.  **Guardia de Seguridad**: `validateX()` (Bloqueante, sin wrapper).
3.  **Lógica de Negocio**: Llamada a Prisma o Servicio.
4.  **Manejo de Errores**: Captura específica (no genérica) o propagación limpia de códigos.
5.  **Retorno**: `Promise<Model>` (Create/Update) o `Promise<void>` (Delete).

#### Código Plantilla (Template)
```typescript
export async function createEntity(data: InputType) {
  // 1. Security
  await validateEditorOrAdmin();

  // 2. Validation
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(APP_ERROR_CODES.VALIDATION_ERROR);

  try {
    // 3. Logic
    const entity = await prisma.entity.create({ ... });
    revalidatePath("/...");
    return entity; // 4. Return Data
  } catch (error) {
    // 5. Error Mapping (No generic swallowing)
    throw mapActionError(error); 
  }
}
```

---

## 🗓️ 3. Plan de Ejecución por Fases

### 🏁 Fase 1: Arquitectura de Errores (Cimientos)
Antes de refactorizar actions, debemos arreglar a dónde lanzan los errores.

1.  **Crear `src/core/errors/app-errors.ts`**:
    *   Mover todos los errores de dominio (Packages, Clients, etc.) fuera de `auth-errors.ts`.
    *   Crear un `error-mapping.ts` central que sepa traducir códigos de Prisma (`P2002`) y Códigos de App (`USER_EXISTS`) a mensajes amigables.
2.  **Limpiar `auth-errors.ts`**: Que solo contenga errores de Login/Session.
3.  **Utilidad `mapActionError`**: Una función helper para usar en los `catch` de las actions que normalice el error sin ocultarlo.

### 🔨 Fase 2: Refactorización de Módulos (Estandarización)
Aplicar el **Patrón Universal** módulo por módulo.

1.  **Clients & Packages**:
    *   Eliminar `try/catch` genéricos que lanzan strings hardcodeados.
    *   Implementar `throw mapActionError(error)`.
    *   Asegurar retornos consistentes (`Promise<Model>`).
2.  **Sessions & Payments**:
    *   Homologar guardias de seguridad (`validateEditorOrAdmin`).
3.  **Users**:
    *   Confirmar eliminación de `adminAction` en create/update (ya realizado parcialmente).

### 🛡️ Fase 3: Tipado Estricto (Hardening)
1.  **Eliminar `error: any`**:
    *   Usar `if (error instanceof Prisma.PrismaClientKnownRequestError)`.
    *   Crear type guards para errores de App.
2.  **Schemas Zod**:
    *   Centralizar schemas en `modulos/[modulo]/schemas.ts` para compartir entre Client y Server Actions.
3.  **Componentes UI**:
    *   Refactorizar componentes que consumen las actions para usar el nuevo mapeo de errores (`getErrorMessage(error.message)`).

---

## 4. Pros y Contras de esta Propuesta

### ✅ Pros
*   **Desacoplamiento**: Auth no sabe de Paquetes. Paquetes no saben de Auth.
*   **Debuggability**: Los errores reales (DB constraint) no se pierden en un "Error genérico".
*   **DX (Developer Experience)**: Un solo patrón para copiar/pegar en nuevos módulos.
*   **UX**: Mensajes de error precisos ("El código X ya existe" vs "Error al guardar").

### ❌ Contras
*   **Esfuerzo Inicial**: Requiere tocar todos los archivos de actions y el sistema de errores.
*   **Curva de Aprendizaje**: El equipo debe usar los códigos (`APP_ERROR_CODES`) y no strings libres.

## 5. Siguientes Pasos Inmediatos
Sugiero comenzar con la **Fase 1 (Arquitectura de Errores)**, ya que refactorizar las actions sin esto resultaría en trabajo doble.

---

## 🎭 7. Manejo de Errores en la UI (Client Components)

### El dilema: `mapAuthError` vs `getErrorMessage`

En componentes de cliente, a veces recibimos un código de error (como `USER_ALREADY_EXISTS`) y necesitamos convertirlo a un mensaje amigable. Actualmente existen dos utilidades:

1.  **`mapAuthError(code)`**: Solo conoce los errores definidos en `AUTH_ERRORS_ES`.
2.  **`getErrorMessage(codeOrMessage)`**: Conoce **AMBOS** (`AUTH_ERRORS_ES` y `APP_ERRORS_ES`).

### 🚦 Guía de Decisión para Componentes de Cliente

| Origen del Error | Qué usar | Por qué |
| :--- | :--- | :--- |
| **`authClient` (Better-Auth)** | `mapAuthError(error.code)` | La librería de auth solo devuelve códigos definidos en el dominio de auth. |
| **Server Actions (Propias)** | **Directo (`error.message`)** | Si la Action usa `mapActionError`, el mensaje ya viene traducido desde el servidor. |
| **Peticiones Híbridas** | `getErrorMessage(error.message)` | Si no sabes si el error es de Auth o de Negocio, esta utilidad cubre ambos flancos. |

### ✅ Recomendación para el Proyecto
Para evitar confusiones, el estándar será:

1.  **En el Servidor**: Siempre usar `mapActionError(error)`. Esto garantiza que lo que llegue al cliente sea texto legible.
2.  **En el Cliente (Actions)**: Capturar el error y mostrar `error.message` directamente.
3.  **En el Cliente (Better-Auth)**: Seguir usando `mapAuthError` o cambiar a `getErrorMessage` para mayor cobertura.

### ❌ Qué NO hacer
```typescript
// 🚫 No re-mapear un error que ya viene traducido del servidor.
// Si el servidor ya envió "El usuario ya existe", mapAuthError no lo encontrará
// y devolverá un mensaje genérico de "Intenta de nuevo".
const message = mapAuthError(error.message); 
```

### Ejemplo de Implementación Unificada (Dialogs)
```typescript
try {
   await createUser(values);
   toast.success("...");
} catch (error: any) {
   // Opción A (Si el servidor está estandarizado):
   toast.error(error.message); 

   // Opción B (Si queremos total seguridad ante códigos raw):
   toast.error(getErrorMessage(error.message));
}
```
