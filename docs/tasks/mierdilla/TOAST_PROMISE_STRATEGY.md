
# 🍞 Toast Promise Strategy: ¿Por qué no lo usamos por defecto?

En `sonner`, la función `toast.promise` es muy popular para manejar estados de carga, éxito y error automáticamente. Sin embargo, en nuestra arquitectura basada en **Result Pattern** (`{ success: boolean, error?: string }`), su uso directo presenta desafíos.

## El Problema: Promesas que no fallan

`toast.promise` determina el estado del toast basándose en si la promesa se **resuelve** (resolve) o se **rechaza** (reject).

*   ✅ **Success:** Promise resolves.
*   ❌ **Error:** Promise rejects (throw).

Nuestras Server Actions **siempre resuelven** (nunca hacen throw al cliente), incluso cuando hay un error de negocio.

```typescript
// Server Action retorna:
{ success: false, error: "Usuario duplicado" }
```

Si pasamos esto a `toast.promise`, Sonner lo interpretará como **ÉXITO** porque la promesa se resolvió correctamente. El usuario vería un check verde ✅ aunque la operación falló.

## Soluciones Evaluadas

### Opción A: Control Explícito (La elegida 🏆)
Manejar manualmente los estados. Es más verboso pero ofrece control total sobre redirecciones, limpieza de formularios y lógica condicional.

```typescript
const toastId = toast.loading("Cargando...");
const result = await action();
toast.dismiss(toastId);

if (!result.success) {
  toast.error(result.error);
  return;
}

toast.success("Éxito");
router.push("/dashboard"); // Control fino de navegación
```

### Opción B: El Wrapper "Thrower" (Alternativa)
Podríamos crear una utilidad que fuerce el rechazo de la promesa si el resultado no es exitoso.

```typescript
// Utility
const promiseAction = async (actionPromise) => {
  const result = await actionPromise;
  if (!result.success) throw new Error(result.error); // 👈 Forzamos el error
  return result;
};

// Uso en componente
toast.promise(promiseAction(createClient(data)), {
  loading: "Creando...",
  success: "Creado!",
  error: (err) => err.message, // Recibe el error forzado
});
```

**Desventajas de Opción B:**
1.  Introduce una capa extra de complejidad.
2.  Hace más difícil manejar acciones post-éxito (como `form.reset()` o `router.push()`) dentro del flujo de la promesa visual.

## Conclusión

Por ahora, mantenemos el **Control Explícito (Opción A)**. 
Es consistente con nuestra filosofía de "No Magic" y asegura que el frontend tenga control preciso sobre qué hacer después de cada resultado, sin pelear contra la librería de UI.
