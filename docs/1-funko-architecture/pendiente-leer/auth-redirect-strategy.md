# Estrategia de Redirección y Control de Acceso (Deep Linking)

## 📌 Contexto y Objetivo
Actualmente, el sistema redirige a los usuarios no autenticados al `/login`, pero pierde el contexto de la ruta original a la que intentaban acceder (Deep Linking). Esto obliga al usuario a navegar manualmente de nuevo tras autenticarse.

El objetivo es implementar un mecanismo que preserve la intención original del usuario (e.g., `/dashboard/analiticas`) mediante la redirección inteligente.

---

## � Alineación con Best Practices de Next.js

Siguiendo la documentación oficial de Next.js (App Router), la arquitectura recomendada distingue claramente entre **Routing** y **Autenticación**:

### 1. El Middleware es una Capa de Ruteo (Proxy liviano)
El archivo `middleware.ts` debe utilizarse **exclusivamente** para lógica rápida y ligera:
*   ✅ Leer cookies.
*   ✅ Redirecciones (`NextResponse.redirect`).
*   ✅ Rewrites (`NextResponse.rewrite`).
*   ❌ **NO** debe realizar consultas a base de datos.
*   ❌ **NO** debe realizar validaciones criptográficas pesadas.

### 2. Defensa en Profundidad (Layered Security)
La seguridad no reside en un solo punto.
*   **Capa 1 (Routing/Middleware):** Control de acceso superficial. *"¿Tienes una cookie con forma de sesión? Si no, te vas."*
*   **Capa 2 (Server Components/DAL):** Validación real. *"¿Es esta sesión válida, no ha expirado y pertenece a un usuario activo?"* (Aquí entra `requireSession` y llamadas a DB).

### 3. Optimización de Recursos (Matchers)
Para evitar ejecuciones innecesarias (y consumo de cuota Edge), el middleware debe estar estrictamente limitado mediante `matcher` a las rutas privadas (e.g., `/dashboard/:path*`), ignorando estáticos, imágenes y rutas públicas.

---

## 🚀 Solución Propuesta: Middleware Ligero

Implementar un `middleware.ts`(proxy.ts) que actúe como controlador de tráfico, separando responsabilidades:

### Responsabilidades
*   **Better-Auth (Librería):** Emite, valida y gestiona el ciclo de vida de la sesión.
*   **Middleware (App):** Decide la navegación basándose en la presencia de artefactos de sesión (cookies).

### Flujo de Implementación

1.  **Intercepción:** El middleware detecta acceso a `/dashboard/*`.
2.  **Verificación Optimista:** Busca la presencia de la cookie de sesión (sin validarla contra DB).
3.  **Decisión:**
    *   **Cookie presente:** Permite el paso (`next()`). La validación real ocurrirá milisegundos después en el Layout/Page mediante `requireSession()`.
    *   **Cookie ausente:** Redirige usando el patrón estándar de query param:
        ```typescript
        return NextResponse.redirect(
          new URL(`/login?redirect=${request.nextUrl.pathname}`, request.url)
        );
        ```

### Ventajas de este enfoque
1.  **Zero DB Cost:** No consume lecturas de base de datos en el Edge, ideal para mantener el proyecto dentro del Free Tier.
2.  **Estándar de Industria:** El uso de `?redirect=` es explícito, predecible y manejado nativamente por el cliente (Login Page).
3.  **UX Superior:** Evita el "Flash of Unauthenticated Content" ya que la redirección ocurre antes de que el cliente reciba HTML.

---

## ✅ Conclusión
Implementar un middleware simple con lógica de "Cookie Check" es la solución técnica más robusta y económica. Cumple con el principio de responsabilidad única y mejora la experiencia de usuario sin comprometer la arquitectura el rendimiento.
