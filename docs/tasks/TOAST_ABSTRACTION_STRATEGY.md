# 🍞 Toast Abstraction Strategy

Este documento evalúa la conveniencia de centralizar el manejo de notificaciones (toasts) mediante un objeto de utilidad global (ej. `appToasts`), similar al patrón usado en `authToasts`.

---

## 🧐 Análisis de la Abstracción de Toasts

En el proyecto actual, `authToasts` centraliza el ciclo de vida de las notificaciones de autenticación. La pregunta es si extender este patrón a todo el proyecto (CRUD de clientes, pagos, etc.).

### ✅ Pros (Ventajas)
1.  **Consistencia Global:** Asegura que todos los mensajes de "Cargando..." usen el mismo icono, duración y estilo.
2.  **Mantenibilidad:** Si decidimos cambiar de librería (ej. de `sonner` a `react-hot-toast`), solo modificamos un archivo en lugar de buscar y reemplazar en 50 componentes.
3.  **Ciclo de Vida Simplificado:** Encapsula el manejo de IDs de toasts (`toastId`) para procesos que requieren `loading` -> `success/error`.
4.  **Legibilidad:** El código del componente queda más limpio al usar `appToasts.success("...")` en lugar de importar la librería directamente.

### ❌ Contras (Desventajas)
1.  **Sobre-ingeniería para Acciones Rápidas:** Para un simple "Cliente borrado", un `toast.success()` directo de la librería es más que suficiente.
2.  **Fragmentación de Importaciones:** Tendríamos que recordar importar nuestra utilidad en lugar de la librería estándar, lo cual puede confundir a nuevos desarrolladores.
3.  **Ocultamiento de Funcionalidades:** Las librerías como `sonner` tienen opciones avanzadas (acciones en el toast, custom JSX) que nuestra abstracción podría ignorar o dificultar.

---

## 🚦 Guía de Uso: Cuándo usar qué

### 1. Usar `toast.success()` / `toast.error()` (Librería Estándar)
**Cuándo:** En el 80% de los casos.
-   Acciones CRUD rápidas (Crear, Editar, Borrar).
-   Mensajes donde el feedback visual del botón (spinner) ya es suficiente.
-   Mensajes simples que no requieren un estado de "Cargando".

### 2. Usar Abstracción Centralizada (`appToasts` / `authToasts`)
**Cuándo:** Procesos que requieren bloqueo o feedback global.
-   **Autenticación:** Login, registro, cambio de contraseña (dominio crítico).
-   **Procesos Largos (>2s):** Generación de reportes, cálculos de analíticas pesadas, imports masivos.
-   **Feedback Multi-paso:** Situaciones donde el toast debe guiar al usuario a través de varios estados.

---

## 💡 Sugerencia para el Proyecto Actual

**No es necesario convertir todo a `appToasts`.** 

El enfoque actual de manejar errores genéricos en toasts estándar dentro de los diálogos es **correcto y suficiente** para la escala del proyecto.

### Recomendación Estratégica:
1.  **Mantener `authToasts`:** Es un patrón excelente para el flujo de autenticación debido a su complejidad.
2.  **No forzar `appToasts` en CRUD:** Seguir usando `toast.success/error` directamente de `sonner` para mantener los componentes ligeros y fáciles de entender.
3.  **La Alternativa Elegante: `toast.promise`:** Para acciones que queremos que muestren carga pero sin crear una utilidad nueva, usar la primitiva de la librería:
    ```tsx
    toast.promise(createClient(data), {
      loading: 'Guardando...',
      success: 'Cliente registrado',
      error: 'Error al registrar',
    });
    ```

## 📋 Comparativa Visual

| Característica | Toast Estándar (`sonner`) | Abstracción (`appToasts`) |
| :--- | :--- | :--- |
| **Simplicidad** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |
| **Control de Carga** | Manual / `.promise` | Automático / Centralizado |
| **Estándar Next.js** | Muy Común | Patrón de Proyectos Grandes |
| **Uso Recomendado** | CRUD General | Auth / Tareas Pesadas |
