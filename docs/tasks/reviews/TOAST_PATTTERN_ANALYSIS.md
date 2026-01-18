# 🧐 Análisis: `toast.promise` vs Result Pattern

Este documento analiza la solución de `toast.promise` propuesta actualmente en el backlog y por qué podría entrar en conflicto con la nueva arquitectura **Result Pattern Lite**.

## 🔴 El Problema de la Solución Actual

La implementación sugerida en `to_do.md` utiliza un patrón de **"Adaptador Forzado"**.

### El Código Analizado
```typescript
// 1. Definimos la promesa
const loginPromise = async () => {
    const { data, error } = await authClient.signIn...
    
    // ⚠️ CONFLICTO: Forzamos un 'throw' para que Sonner reaccione
    if (error) throw new Error(getErrorMessage(error.code));
    return data;
};

// 2. Ejecutamos con toast.promise
toast.promise(loginPromise(), { ... });
```

### ❌ Crítica: ¿Por qué esto es fricción innecesaria?

1.  **Contradice el Result Pattern Lite:** Acabamos de decidir que los errores de negocio *no* deben ser excepciones (`throw`). Aquí estamos creando una función (`loginPromise`) cuyo único propósito es romper esa regla: toma un resultado limpio (`{ error }`) y lo convierte en una excepción sucia para que `toast.promise` pinte rojo.
2.  **Sobre-abstracción (Overengineering):** Estás envolviendo una llamada ya existente en una función asíncrona desechable solo para satisfacer la API de una librería de UI.
3.  **Pérdida de Control de Flujo:** Al delegar todo al `toast.promise`, el manejo de estados intermedios (como `setError` local del formulario) queda enterrado dentro del wrapper o en callbacks del toast, dispersando la lógica.

---

## 🛤️ Alternativas

### Opción A: Flujo Explícito / Imperativo (Recomendada)
Usar `toast.loading` manual o simplemente estado de React, y luego `toast.success/error` según el resultado.

```typescript
async function onSubmit(values) {
  setLoading(true); // Bloquea UI
  // Opcional: const toastId = toast.loading("Iniciando sesión...");

  // 1. Llamada limpia (Result Pattern)
  const { data, error } = await authClient.signIn.email(values);

  setLoading(false); 
  // Opcional: toast.dismiss(toastId);

  // 2. Manejo de Error (Lineal)
  if (error) {
    const msg = getErrorMessage(error.code);
    setError(msg); // Feedback en texto rojo del form
    toast.error(msg); // Feedback flotante (si se desea redundancia)
    return;
  }

  // 3. Éxito
  toast.success("¡Bienvenido!");
  router.push("/dashboard");
}
```

#### ✅ Pros
*   **Coherencia Total:** Sigue estrictamente el Result Pattern (`if (error) ...`).
*   **Cero Magia:** No hay wrappers, ni `throw` falsos, ni promesas anidadas.
*   **Flexibilidad:** Puedes actualizar el estado del formulario (`setError`) directamente en el flujo principal.

#### ❌ Contras
*   Verbosidad: Escribes 2 o 3 líneas más que con `toast.promise`.

---

### Opción B: Wrapper de Adaptación (La actual)
Crear funciones intermedias que lancen errores.

#### ✅ Pros
*   Visualmente "bonito" en el frontend (un bloque `toast.promise`).
*   Maneja loading/success/error automágicamente en la UI.

#### ❌ Contras
*   **Deuda Técnica:** Obliga a mantener lógica de "traducción" de errores (Object -> Throw) en cada componente.
*   **Falsos Positivos:** Si ocurre un error técnico *real* dentro del wrapper, se mezcla con los de negocio.

---

### Opción C: Custom Hook / Utility (High Abstraction)
Crear un `useActionToast` que acepte nuestro Result Pattern y lo maneje internamente.

```typescript
// Abstracción hipotética
const { execute } = useActionToast(authClient.signIn.email, {
  onSuccess: (data) => router.push(...),
  onError: (err) => setError(err)
});
```

#### ✅ Pros
*   Limpia mucho el componente.

#### ❌ Contras
*   **Overengineering Alto:** Introduces una "caja negra" que el equipo debe aprender.
*   Oculta el flujo real de datos.

---

## 🏆 Recomendación para el Proyecto Actual

**Adopta la Opción A (Flujo Explícito).**

1.  **Por Coherencia:** Si ya decidimos que `success: false` es la norma, no debemos usar herramientas que nos obliguen a usar `throw` para lógica de negocio.
2.  **Por Simplicidad:** Es más fácil leer un `if (error)` que entender por qué se está lanzando una excepción manual dentro de un wrapper temporal.
3.  **Mejor UX de Formularios:** En login/registros, el error *suele* ir en línea (texto rojo bajo el input) más que en un toast. El flujo explícito facilita llamar a `setError` y `toast` selectivamente.


---

## 🗑️ Decisiones Finales & Limpieza

### 1. ¿Debo eliminar `src/core/auth/auth-toasts.ts`?
**SÍ, ABSOLUTAMENTE.**
*   **Diagnóstico:** Es un "Passthrough Anti-pattern". Solo redirige llamadas a `sonner` sin añadir valor, lógica o estilos.
*   **Acción:** Elimínalo y usa `import { toast } from "sonner"` directamente. Es un estándar de industria, no necesitas renombrarlo.

### 2. ¿Necesito una función `appToast` global para cargas largas?
**NO.**
*   **Por qué:** Crear un `appToast` genérico suele terminar en el mismo problema que `safeAction` o `authToasts`: una abstracción que intenta cubrir demasiados casos y termina obligándote a adaptar tu código a la herramienta.
*   **Alternativa Recomendada:**
    *   **90% de los casos (CRUD/Negocio):** Usa el **Flujo Explícito** (Opción A). Estado `loading` local + `toast.success/error`.
    *   **10% de los casos (Uploads/Importaciones masivas):** Usa `toast.promise` **directamente** en ese componente.
        *   *Ejemplo:* Subir un archivo de 50MB. Es una promesa técnica real, no una regla de negocio. Ahí `toast.promise` brilla por sí solo sin wrappers.

**Resumen del Plan:**
1.  🔥 Borrar `auth-toasts.ts`.
2.  ✅ Usar `toast` nativo de Sonner.
3.  ✅ Adoptar Opción A (Explícita) como estándar.

---

## 👥 Perspectiva: Solo-Dev vs. Equipo

### ¿Un Client Component "limpio" justifica la abstracción?
A menudo confundimos "Código Corto" con "Código Limpio".
*   **Código Corto (Abstraction):** `useAction(createUser)` → 1 línea. Esconde lo que pasa.
*   **Código Limpio (Explicit):** 10 líneas de lógica clara. Muestra exactamente qué pasa.

### Escenario 1: Eres un Solo-Dev (Tu situación actual)
Tu mayor enemigo no es escribir 5 líneas extra, es **olvidar cómo funcionaban tus propias abstracciones** dentro de 3 meses.
*   Con **Flujo Explícito (Opción A):** Si vuelves en 6 meses al `LoginForm`, verás `setLoading`, `await`, `if error`. Entenderás la lógica en 1 segundo porque es JavaScript estándar.
*   Con **Abstracciones:** Tendrás que abrir 3 archivos (`auth-toasts.ts`, wrappers, helpers) para recordar por qué el toast no aparece o por qué no se cierra.

### Escenario 2: El Equipo Crece (Futuro)
Si contratas a un Junior o un nuevo Senior:
*   **Con Código Explícito:** Solo necesitan saber React. Pueden ser productivos el Día 1.
*   **Con Abstracciones "Magicas":** Tienen que aprender "Tu Framework Interno". Tienen que preguntar "¿Dónde está la documentación de `appToast`?".

### CONCLUSIÓN
La "limpieza" visual que ganas ocultando lógica debajo de la alfombra (wrappers) se paga con **carga cognitiva**.
Para un proyecto de este tamaño, y pensado para escalar, **la explícitabilidad vence a la "magia" siempre.** Es mejor tener componentes de 100 líneas fáciles de leer que componentes de 20 líneas imposibles de entender sin navegar por 5 archivos.
