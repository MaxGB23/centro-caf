# Propuesta: Manejo de Errores de Negocio vs. Técnicos

## Qué SÍ cambiaría (clave)

### 🔴 Regla de oro (mi recomendación)
- Solo lanza excepciones para **errores técnicos**.
- Los **errores de negocio** son **resultados**.

---

## Propuesta Simplificada: "Result Pattern Lite"

Esta versión elimina las abstracciones genéricas (`safeAction`) y favorece un flujo explícito y fácil de leer.

### 1. El Tipo Base (Minimalista)
Mantenemos un tipo simple para estandarizar respuestas.

```typescript
// src/core/types/action-result.ts
export type ActionResult<T> = 
  | { success: true; data: T } 
  | { success: false; error: string; count?: number }; // 'error' es el código, 'count' opcional para info extra
```

### 2. La Server Action (Explícita)
En lugar de envolver todo en `safeAction`, usamos `try/catch` localmente solo cuando hay riesgo de error de negocio (ej. duplicados).

**Regla:** 
- Si es un resultado esperado (usuario ya existe, sin saldo) → `return { success: false }`
- Si es un fallo del sistema (DB caída) → `throw` (o dejar que falle)

```typescript
export async function createUser(data: UserInput): Promise<ActionResult<User>> {
  // 1. Validaciones previas claras (Business Logic)
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    return { success: false, error: APP_ERROR_CODES.USER_ALREADY_EXISTS };
  }

  try {
    // 2. Operación principal
    const user = await prisma.user.create({ data });
    return { success: true, data: user };

  } catch (error) {
    // 3. Captura SOLO lo que puede convertirse en error de negocio
    if (isPrismaUniqueConstraintError(error)) {
       return { success: false, error: APP_ERROR_CODES.USER_ALREADY_EXISTS };
    }

    // 4. Errores Técnicos Reales: Deja que exploten (o haz log y re-lanza)
    // Next.js capturará esto y mostrará el Error Boundary o un toast genérico.
    console.error("Error crítico creando usuario:", error);
    throw error; 
  }
}
```

### 3. El Cliente (Sin Try/Catch)
El consumo es lineal. Solo nos preocupamos por los casos de "no éxito" que nosotros controlamos.

```typescript
const onSubmit = async (values) => {
  // Caso 0: Validación Local de UI (Inline)
  if (!values.confirmParam) {
     toast.error("Debes confirmar la operación"); // ✅ Regla de UI -> Inline
     return;
  }

  const result = await createUser(values);

  // Caso 1: Error de Negocio (Constante)
  if (!result.success) {
    toast.error(getErrorMessage(result.error)); // ✅ Regla de Negocio -> Constante
    return;
  }

  // Caso 2: Éxito
  toast.success("Usuario creado");
  setOpen(false);
};
```

---

## Comparación: Complejo vs. Simple

| | Arquitectura "Enterprise" (Anterior) | **Propuesta Lite (Nueva)** |
| :--- | :--- | :--- |
| **Abstracción** | `safeAction(prisma.call)` oculta el código | `try/catch` explícito y visible |
| **Depuración** | Stack trace cortado por el wrapper | Stack trace original intacto |
| **Flexibilidad** | Rígido, requiere adaptar todo al wrapper | Flexible, usa `try/catch` donde se necesite |
| **Cognitive Load** | **Alta**: Debes entender `safeAction` y sus tipos | **Baja**: Es JavaScript estándar |
| **Consistencia** | Fuerza un estándar estricto | Confía en la disciplina del desarrollador |

## Veredicto

Esta propuesta simplificada cumple con lo solicitado:
1.  **Mantiene la separación:** Errores de negocio son valores (`success: false`), Errores técnicos son excepciones (`throw`).
2.  **Elimina magia:** No hay funciones wrapper genéricas difíciles de tipar.
3.  **Facilita la lectura:** Ves exactamente qué hace la función línea por línea.

Es la estrategia recomendada para el tamaño y fase actual del proyecto. Solo abstrae lo que se repite mucho (códigos de error), no el flujo de control.


---

## 🧠 Guía de Categorización: ¿Cuándo usar Constantes?

El criterio fundamental para centralizar un error no es si este se muestra en un `toast`, sino su **naturaleza dentro del dominio del negocio**.

### 1. Errores de Negocio (Requieren Constantes)
✅ **Deben definirse en `APP_ERROR_CODES` si cumplen con uno o más de estos criterios:**

*   **Reutilización:** El error aparece en múltiples flujos (ej: "Usuario no encontrado").
*   **Volatilidad de Copy:** El mensaje es propenso a cambios por parte del equipo de producto.
*   **Regla de Negocio:** Define una restricción core del sistema (ej: "Saldo insuficiente").
*   **Internacionalización/Traducción:** El error debe ser extraído para soportar otros idiomas en el futuro.
*   **Testeabilidad:** Necesitas validar el código exacto en pruebas unitarias o de integración.

**Ejemplos:**
- `APP_ERROR_CODES.USER_ALREADY_EXISTS`
- `APP_ERROR_CODES.INSUFFICIENT_BALANCE`
- `APP_ERROR_CODES.PACKAGE_NOT_FOUND`

> [!TIP]
> Si una regla es de dominio, debe ir a constantes **aunque hoy solo se use en un lugar**.

---

### 2. Errores de Interfaz (Hardcoded / Inline)
❌ **No necesitan una constante (pueden ir como strings literales) si:**

*   **Son estrictamente locales:** Pertenecen exclusivamente a una pantalla o interacción específica.
*   **Son contextuales:** El mensaje no tendría sentido o utilidad fuera de su componente actual.
*   **Son validaciones visuales:** Ayudas para que el usuario complete un flujo (ej: "Selecciona al menos un elemento").

**Ejemplos válidos:**
- `toast.error("Selecciona al menos un elemento");`
- `toast.error("Debes aceptar los términos y condiciones");`
- `toast.error("No hay cambios para guardar");`

---

### 3. Anti-patrones a evitar
Evita "inflar" el archivo de constantes con mensajes que pertenecen a la lógica de UI. Esto dificulta la lectura y el mantenimiento.

*   ❌ **No hacer:** `APP_ERROR_CODES.SELECT_AT_LEAST_ONE_ITEM`
*   ❌ **No hacer:** `APP_ERROR_CODES.NO_CHANGES_TO_SAVE`

---

### 💡 El Filtro Definitivo
Un `toast` es solo un canal de salida. Para decidir si crear una constante, hazte esta pregunta:

> **"¿Este error existiría si mañana decidiéramos cambiar radicalmente la interfaz de usuario?"**

*   **SÍ** $\rightarrow$ Es una regla de negocio: **Usa una Constante**.
*   **NO** $\rightarrow$ Es un detalle de UI: **Mantenlo Inline**.


### 🧩 Regla de Manejo de Errores

- Las reglas de negocio no se lanzan como excepciones.
- Usar return { success: false } para errores esperados del dominio (ej. usuario ya existe, sin saldo).
- Usar throw solo para fallos técnicos reales o errores inesperados (DB, red, bugs).

Las excepciones indican que el sistema falló.
Los resultados indican que el objetivo del usuario no se pudo cumplir.
