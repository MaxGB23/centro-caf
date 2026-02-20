# 🚀 Fase 2: Agendamiento Rápido desde la Agenda (Deep Linking)

Esta funcionalidad es el puente entre el "Visor de Disponibilidad" (`/agenda`) y el flujo de trabajo actual en el Perfil del Cliente.

**Objetivo:** Permitir que la secretaria seleccione un hueco libre en el calendario y sea "transportada" mágicamente al formulario de creación de sesión del cliente correcto, con la fecha y hora ya llenas.

---

## 1. El Flujo de Usuario (UX)

1.  **Exploración:** La secretaria abre `/agenda` y ve un hueco libre el "Martes a las 4:00 PM".
2.  **Selección del Hueco:** Al hacer clic en el hueco vacío, se abre un pequeño modal o buscador: *"¿A quién quieres agendar aquí?"*.
3.  **Búsqueda Rápida:** Escribe "Juan" -> Selecciona "Juan Pérez".
4.  **Redirección Inteligente:** El sistema la lleva a `/dashboard/cliente/juan-perez-id`.
5.  **Apertura Automática:** Al cargar la página, el modal **"Nueva Sesión"** se abre solo, con:
    *   **Fecha:** Martes XX/XX
    *   **Hora:** 16:00
    *   **Cliente:** Juan Pérez (Contexto actual)

---

## 2. Implementación Técnica (Deep Linking)

No necesitas duplicar la lógica de creación de sesiones en el calendario. Usarás **URL Parameters** para controlar el componente `ClientSummary`.

### A. La URL Mágica
Cuando seleccionas al cliente en la agenda, rediriges usando una URL con "instrucciones":

```typescript
// Desde /agenda
router.push(
  `/dashboard/cliente/${clientId}?action=new-session&date=2024-05-20&time=16:00`
);
```

### B. Recepción en `ClientDetailView` (o `ClientSummary`)
El componente que contiene el diálogo de sesión (`ClientSummary`) debe escuchar estos parámetros al montarse.

**Modificación en `src/modules/clients/components/details/client-summary.tsx`**:

```tsx
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

// ... dentro del componente ClientSummary
const searchParams = useSearchParams();

useEffect(() => {
  const action = searchParams.get("action");
  const dateParam = searchParams.get("date");
  const timeParam = searchParams.get("time");

  if (action === "new-session" && !openAddSession) {
    // 1. Abrir el modal automáticamente
    setOpenAddSession(true);
    
    // 2. (Opcional) Podrías pasar estos valores al Dialog como initialValues
    // Esto requiere modificar CreateSessionDialog para aceptar props de pre-llenado
  }
}, [searchParams]);
```

### C. Adaptación del `CreateSessionDialog`
El diálogo debe aceptar valores iniciales opcionales (`initialDate`, `initialTime`) en sus props, para que `react-hook-form` los use como `defaultValues` en lugar de la fecha/hora actual.

---

## 3. ¿Por qué es la mejor estrategia? (Clean Architecture)

1.  **DRY (Don't Repeat Yourself):** Toda la lógica compleja de "Checar saldo del paquete", "Validar paquete activo", "Calcular deuda" **se queda donde ya está** (`ClientSummary`). No tienes que reimplementarla en el calendario.
2.  **Seguridad:** Al redirigir al perfil, obligas al sistema a cargar el estado más reciente del cliente. Si el cliente debe dinero o su paquete venció hace 1 minuto, el `ClientSummary` se dará cuenta y bloqueará/advertirá la acción normalmente.
3.  **Cero Deuda Técnica:** El calendario sigue siendo "tonto" (solo visualiza y redirige). No tiene lógica de negocio.

## 4. Resumen de Cambios Requeridos
| Componente | Cambio Técnico |
| :--- | :--- |
| **Página `/agenda`** | Nuevo buscador de clientes (combobox) al hacer clic en slot. |
| **`ClientSummary`** | `useEffect` para leer `?action=new-session`. |
| **`CreateSessionDialog`** | Aceptar props `initialDate` e `initialTime`. |

Esta evolución convierte tu visor pasivo en una herramienta de productividad potente sin arriesgar la estabilidad del sistema.
