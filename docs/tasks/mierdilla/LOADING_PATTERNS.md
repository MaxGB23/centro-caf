# ⏳ Loading Patterns & State Management

Este documento define el estándar para manejar estados de carga (loading states) y feedback visual en la aplicación.

## 🎯 Objetivo
Unificar la experiencia de usuario (UX) mediante patrones consistentes de UI y gestión de estado, priorizando las primitivas modernas de React (Next.js).

---

## 🎨 UI: Patrón `LoadingButton`

Debemos evitar implementaciones manuales de spinners dentro de botones estándar. Usamos un componente centralizado.

### ✅ Implementación Correcta
Usar `LoadingButton` ubicado en `src/shared/components/ui/loading-button.tsx`.

```tsx
import { LoadingButton } from "@/shared/components/ui/loading-button";

// Caso 1: Acción estándar (el texto se mantiene, spinner a la izquierda)
<LoadingButton loading={isPending}>
  Guardar Cambios
</LoadingButton>

// Caso 2: Acción con texto de carga explícito
<LoadingButton 
  loading={isCreating} 
  loadingText="Creando usuario..."
>
  Confirmar
</LoadingButton>
```

### ❌ A evitar (Anti-patrones)
```tsx
// 🚫 No inyectar spinners manualmente repetidamente
<Button disabled={loading}>
  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
  Guardar
</Button>

// 🚫 No usar ternarios que causen layout shifts (cambios de tamaño)
<Button>
  {loading ? "Cargando..." : "Guardar"}
</Button>
```

```

### 🔒 Bloqueo de Interacción (Inputs)

Es vital prevenir la edición de datos mientras se procesa una solicitud para evitar condiciones de carrera (race conditions) o inconsistencias.

#### Regla
- **TODOS** los campos del formulario (Inputs, Selects, Checkboxes) deben deshabilitarse cuando `isPending` o `loading` es `true`.
- No basta con deshabilitar el botón de envío.

#### Implementación Recomendada
Pasar la prop `disabled` explícitamente a cada componente de entrada.

```tsx
<Input 
  placeholder="Nombre" 
  {...field} 
  disabled={isPending} // 👈 Obligatorio
/>
```

---

## ⚡ Gestión de Estado (Hooks)

Elegir el hook correcto es crucial para el rendimiento y la responsividad de la interfaz.

### 1. `useTransition` (Preferido para Server Actions)
Es el estándar moderno de React/Next.js para mutaciones de datos. Permite que la UI siga siendo responsiva durante la actualización.

**Cuándo usar:**
- Al llamar Server Actions (Create, Update, Delete).
- En Dialogs y Forms conectados a base de datos.

```tsx
const [isPending, startTransition] = useTransition();

const onSubmit = (values: FormValues) => {
  startTransition(async () => {
    // La UI no se congela aquí
    const result = await createUserAction(values);
    if (result.error) toast.error(result.error);
    else toast.success("Creado");
  });
};
```

### 2. `useState`
Reservado para interacciones puramente del cliente o flujos secuenciales complejos donde necesitamos control manual granular.

**Cuándo usar:**
- Formularios de Login/Auth (donde la librería de auth maneja la sesión).
- Pasos múltiples en cliente (Wizard) antes de enviar al servidor.
- Cuando la lógica no es una Server Action directa.

```tsx
const [loading, setLoading] = useState(false);

const handleLogin = async () => {
  setLoading(true);
  try {
    await authClient.signIn(); 
    // Redirección manual o manejo de error exótico
  } finally {
    setLoading(false);
  }
};
```

---

## 📋 Guía de Decisión por Caso de Uso

| Caso de Uso | Hook Recomendado | Componente UI | Por qué |
| :--- | :--- | :--- | :--- |
| **Login / Auth** | `useState` | `LoadingButton` | Control preciso sobre redirecciones y manejo de errores de librerías de terceros (Auth.js/BetterAuth). |
| **Crear/Editar (Dialogs)** | `useTransition` | `LoadingButton` | Estándar de Next.js. Maneja automáticamente la prioridad de renderizado. |
| **Borrar (Delete)** | `useTransition` | `LoadingButton` | Ideal para acciones rápidas que invalidan caché (revalidatePath). |
| **Filtros/Búsqueda** | `useTransition` | `Input` + `Spinner` | Evita bloquear el input del usuario mientras se filtra la URL. |
