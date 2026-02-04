# 🛠️ Mejores Prácticas: Conversión de Tipos (Zod + RHF)

En el desarrollo de formularios, el manejo de tipos (especialmente strings que deben ser números) es una fuente común de errores. Aquí tienes una comparativa de estrategias, de la más básica a la más profesional.

---

## 🟡 Opción 1: Conversión "a mano"
Es la forma más directa pero también la más propensa a errores.

```typescript
// En el onSubmit o en el Action
amount: Number(amount)
```

*   ✔️ **Pros:** Funciona inmediatamente.
*   ❌ **Contras:** Frágil, repetitivo y muy fácil de olvidar en codebases grandes. Es aceptable para prototipos rápidos, pero no para producción.

---

## 🟢 Opción 2: `valueAsNumber` (HTML / RHF)
Delegamos la responsabilidad al binding del formulario.

```tsx
<input
  type="number"
  {...register("amount", { valueAsNumber: true })}
/>
```

*   ✔️ **Resultado:** `data.amount` llega directamente como `number`.
*   ✔️ **Pros:** El formulario ya trabaja con números, eliminando conversiones manuales.
*   ⚠️ **Ojo:** Si el input está vacío, RHF devuelve `NaN`. Debes manejar esto en el schema de Zod:
    ```typescript
    amount: z.number().positive() // Zod rechazará NaN automáticamente
    ```

---

## 🟢🧠 Opción 3: `z.preprocess` (La Opción Pro 🏆)
Esta es la mejor práctica porque centraliza la lógica de transformación y validación en un solo lugar: **Zod**.

### Implementación:
```typescript
const createPaymentFormSchema = z.object({
  amount: z.preprocess(
    (val) => Number(val), // 1. Transforma el valor
    z.number().positive()  // 2. Valida el resultado
  ),
});
```

### ¿Por qué es superior?
1.  **Punto Central de Verdad:** Zod se encarga de normalizar los datos, no importa si vienen del frontend o de un script externo.
2.  **Transparencia:** El frontend puede enviar `string` y el backend recibir `string`, pero Zod garantiza que tu lógica de negocio siempre vea un `number`.
3.  **Inferencia Perfecta:** Al usar `z.infer`, el tipo resultante será `number` en toda tu aplicación.

---

## 🏗️ Patrón Recomendado (Arquitectura Ideal)

El flujo de datos debe ser predecible:

1.  **Frontend:** Los inputs envían datos crudos (strings).
2.  **Capa de Validación (Zod):** Transforma (`preprocess`) y valida.
3.  **Backend/Service:** Recibe datos limpios y tipados.
4.  **DB:** Almacena datos confiables.

> **Flujo Ideal:** Usuario → Input → **Zod (Árbitro)** → App → DB

---

## 🧠 Regla de Oro
**"Nunca confíes en los tipos del input; confía siempre en tu Schema."**
El schema no solo valida, define la **forma real** y definitiva de tus datos.

---

## 🚀 ¿Qué te recomiendo hacer ahora?

1.  **Mueve la conversión** de `amount` al schema usando `z.preprocess`.
2.  **Usa `z.infer`** como la única fuente para tus tipos de valores.
3.  **Elimina los `Number(amount)`** manuales en tus componentes.
4.  **Deja que Zod sea el árbitro** de tu aplicación.
