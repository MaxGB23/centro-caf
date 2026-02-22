# 🔍 Análisis y Optimización del Client Search Dialog

Este documento analiza el funcionamiento de la barra de búsqueda en el componente `ClientSearchDialog` (`src/modules/agenda/components/client-search-dialog.tsx`) y propone soluciones para mejorar su rendimiento, escalabilidad y mantenibilidad, basándose en los patrones establecidos en `module-search-flow.md`.

---

## 🛠️ Cómo funciona actualmente

El componente `ClientSearchDialog` implementa una búsqueda en tiempo real de clientes para agendar citas.

1. **Estado Local**: Utiliza `useState` para manejar el `query` (texto del usuario), `results` (clientes encontrados) e `isSearching` (estado de carga).
2. **Entrada del usuario**: En la función `handleSearch`, cada vez que el usuario teclea (evento `onChange`):
   - Actualiza el estado del `query`.
   - Verifica si la longitud es menor a 2 caracteres y limpia los resultados si es así.
   - Activa el estado `isSearching`.
3. **Petición al Servidor**: Utiliza `startTransition` originario de React Concurrent Mode para encapsular la llamada a `searchClientsForAgenda(value)`. Esto le dice a React que la actualización de la UI posterior a la promesa es de baja prioridad.
4. **Respuesta**: Al completarse la promesa, guarda los resultados y detiene el loading indicator.

### ⚠️ El Problema Actual

Aunque el uso de `startTransition` es excelente para mantener la UI responsiva, **no previene la ejecución de la función o la llamada de red.**
Actualmente, si un usuario escribe rápidamente "Juan", se ejecutarán llamadas a la acción de servidor (`searchClientsForAgenda`) de manera consecutiva:
- "Ju" -> 📡 Fetch 1
- "Jua" -> 📡 Fetch 2
- "Juan" -> 📡 Fetch 3

Esto genera:
- Sobrecarga en el servidor / base de datos con consultas obsoletas.
- Posibles **Race Conditions**: Si el Fetch 1 tarda más que el Fetch 3, los resultados antiguos podrían sobreescribir a la búsqueda final, mostrando incongruencias (aunque React 18 maneja mejor esto con Concurrent Features, la carga de red y base de datos ya sucedió).

---

## 🤔 ¿Es buena idea aplicar un Debounce?

**Sí, es una excelente idea.** 
Como se recomienda en `module-search-flow.md`, implementar un debounce (esperar un tiempo de inactividad, por ej. 300ms - 500ms, antes de disparar la búsqueda) es la práctica estándar y más óptima para cualquier entrada de texto asíncrona.

### Diferencia clave con la Tabla Principal
A diferencia del dashboard principal (`ClientsTable`) donde **sincronizamos el debounce con la URL** (usando `nuqs`), en el `ClientSearchDialog` es un componente flotante y efímero (Modal). **No necesitamos ni queremos sincronizar esta búsqueda con los Search Params de la URL.** Ensucia la URL y altera la navegación de forma innecesaria. 

Por lo tanto, la optimización debe basarse únicamente en **estado local debounced**, aislando el comportamiento dentro del modal.

---

## 🚀 Soluciones para Escalabilidad y Mantenibilidad

Para que este proceso sea robusto a nivel proyecto, se proponen las siguientes arquitecturas:

### Solución 1: Hook `useDebounce` (Recomendado)
Crear un Custom Hook en tu carpeta de utilidades u hooks (ej. `src/hooks/use-debounce.ts`). Este patrón es el más limpio ya que separa la lógica de tiempo del componente.

```tsx
// 1. Hook (Extraído para reutilización en todo el proyecto)
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// 2. Uso en ClientSearchDialog.tsx
const [query, setQuery] = useState("");
const debouncedQuery = useDebounce(query, 500); // 500ms de retraso

// Efecto que reacciona solo cuando el valor "debounced" cambia
useEffect(() => {
  if (debouncedQuery.length < 2) {
    setResults([]);
    return;
  }
  
  startTransition(async () => {
    const clients = await searchClientsForAgenda(debouncedQuery);
    setResults(clients);
  });
}, [debouncedQuery]);
```
**Ventajas:** Código desacoplado, testeable, no ensucia el Event Handler (`onChange` se vuelve puramente sincrónico seteando un string).

### Solución 2: Usar `use-debounce` (Librería Externa)
Si ya usas utilidades instaladas, el paquete de npm `use-debounce` es el estándar en React. Funciona de manera idéntica a la Solución 1, pero viene con optimizaciones de ciclo de vida maduras.

### Solución 3: Caché del Lado del Cliente (React Query o SWR)
Dado que es una búsqueda modal, si un usuario escribe "Juan", luego borra a "Jua", y vuelve a "Juan", volveremos a hacer el Server Action. 
Si bien para esta escala el Debounce soluciona el 90% del problema, a futuro un paso arquitectónico "Enterprise" sería mover `searchClientsForAgenda` a una query cacheadada usando TanStack Query (`useQuery`), de esta manera, la caché local responde de manera instantánea a búsquedas repetidas.

### Solución 4: Cancelación de Peticiones (AbortController)
Si conviertes tu Server Action en un Proxy API route genérico en el futuro, es indispensable implementar un `AbortController`. Esto le dice al browser "cancela la petición de red número 1 si estamos haciendo la número 2". *Nota: Las Server Actions nativas aún tienen limitantes con `AbortController` al invocar funciones de manera directa, por lo que el enfoque Debounce es vital*.

---

## 🎯 Conclusión

1. Aplica un **Debounce local (300-500ms)** basado en estado (`useState` + `useEffect`) o mediante un hook genérico.
2. **Evita URL State (`nuqs`)** para este modal en específico, preservando el estado efímero del diálogo.
3. Este cambio eliminará búsquedas innecesarias en tu base de datos, acelerando el dashboard sin modificar tu modelo de Prisma actual y estando alineado al diseño del `module-search-flow.md`.
