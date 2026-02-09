# ⏳ Patrones de Loading & useTransition

Este documento define la estrategia estándar para gestionar estados de carga en la aplicación, priorizando la UX y el rendimiento de React Server Components (RSC).

## 📋 Tabla de Decisión Rápida

| Caso de Uso | Hook Recomendado | Componente UI | Por qué |
| :--- | :--- | :--- | :--- |
| **Login / Auth** | `useState` | `LoadingButton` | Control manual requerido para redirecciones complejas y manejo de errores de librerías externas (BetterAuth). |
| **Crear/Editar (Dialogs)** | `useTransition` | `LoadingButton` | **Estándar de Oro**. Permite que el Dialog se mantenga abierto mientras el servidor procesa y revalida. |
| **Borrar (Delete)** | `useTransition` | `LoadingButton` / `Dropdown` | Ideal para acciones destructivas. Mantiene la UI responsiva mientras `revalidatePath` actualiza la lista de fondo. |
| **Filtros/Búsqueda** | `useTransition` | `Input` + `Spinner` | Evita que la UI se congele (non-blocking) mientras se actualiza la URL y se refresca la tabla. |
| **Datos Iniciales** | `Suspense` | `Skeleton` | Para la carga inicial de páginas completas o secciones grandes (Page Load). |

---

## 🛠️ Implementación Estándar (Dialogs & Actions)

En lugar de `useState` (`const [loading, setLoading] = useState(false)`), usamos `useTransition` para marcar actualizaciones de estado como "no urgentes" y permitir que React gestione la concurrencia.

### ❌ Forma Incorrecta (Legacy)
```tsx
const [loading, setLoading] = useState(false);

async function onSubmit(data) {
  setLoading(true); // Bloqueo manual
  await serverAction(data);
  setLoading(false); // Desbloqueo manual
  setOpen(false);
}
```

### ✅ Forma Correcta (Modern React)
```tsx
import { useTransition } from "react";

// ... dentro del componente
const [isPending, startTransition] = useTransition();

function onSubmit(data) {
  startTransition(async () => {
    // 1. Ejecutar Server Action
    const result = await serverAction(data);

    // 2. Manejar Resultado
    if (!result.success) {
      toast.error(result.error);
      return; // No cerramos el dialog si falló
    }

    // 3. Éxito
    toast.success("Creado correctamente");
    form.reset();
    setOpen(false); // Se cierra SOLO cuando todo terminó
  });
}

// UI
// IMPORTANTE: Deshabilitar inputs y botones mientras carga
<fieldset disabled={isPending}>
  <Input name="name" />
  <Button type="submit">
    {isPending && <IconLoader className="animate-spin" />}
    Guardar
  </Button>
</fieldset>
```

## 🧠 ¿Por qué `useTransition`?

1.  **Integración con Server Actions:** Cuando usas `revalidatePath` en el servidor, Next.js necesita tiempo para regenerar el HTML. `useTransition` espera automáticamente a que ese proceso termine antes de poner `isPending` en false.
2.  **Evita "Flashes" de UI:** Con `useState`, a veces el loader desaparece *antes* de que la data nueva llegue, mostrando datos viejos por milisegundos. `useTransition` sincroniza el loader con la llegada de la nueva data.
3.  **Prevención de Doble Envío:** Al deshabilitar los inputs (idealmente con `<fieldset disabled={isPending}>`), evitamos que el usuario edite datos mientras se procesan o envíe el formulario dos veces.


---

## 🔍 Reglas para Filtros (Search & URL)

Para inputs de búsqueda que actualizan la URL (`router.push` o `router.replace`), envolver la navegación en `startTransition` es obligatorio para una experiencia suave.

```tsx
function handleSearch(term: string) {
  startTransition(() => {
    router.replace(`?q=${term}`); // La UI no se congela
  });
}
// Mostrar spinner global o local si isPending es true
```
