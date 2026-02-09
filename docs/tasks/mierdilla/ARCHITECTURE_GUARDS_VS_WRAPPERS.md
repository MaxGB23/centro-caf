# Análisis de Arquitectura: Dualidad Guards vs Action Utils

**Fecha:** 2026-01-14
**Tema:** Coexistencia de `src/core/auth/guards.ts` y `src/core/auth/action-utils.ts`.

## 1. El Dilema
A primera vista, parece redundante tener dos formas de proteger Server Actions:
1.  **Guards** (`validateAdmin`): Funciones simples que lanzan error si fallan.
2.  **Wrappers** (`adminAction`): Higher-Order Functions que envuelven la lógica.

¿Es una buena arquitectura mantener ambos? **SÍ, absolutamente.**

## 2. Justificación Técnica

Esta separación no es redundancia, es **Segregación de Responsabilidades (SoC)** basada en el "Nivel de Abstracción".

### A. Los Guards (`guards.ts`) = "The Bouncers" (Porteros)
*   **Responsabilidad Única:** Seguridad Pura.
*   **Pregunta que responden:** "¿Tienes permitido entrar aquí?"
*   **Comportamiento:** Bloqueante (Throw). No les importa qué harás adentro, solo si puedes pasar.
*   **Uso Ideal:** Actions que son "stateless" respecto al usuario (ej. borrar un cliente, crear un paquete).
*   **Ventaja:** Bajo acoplamiento. Puedes usarlos dentro de otras funciones, en componentes de servidor, o al principio de scripts.

### B. Los Wrappers (`action-utils.ts`) = "The Context Providers" (Anfitriones)
*   **Responsabilidad Única:** Inyección de Dependencias (Contexto).
*   **Pregunta que responden:**, "Ya que entraste, ¿quién eres y qué necesitas de mí?"
*   **Comportamiento:** Envolvente. Ejecutan el guard, obtienen la sesión, y te la entregan limpia (`{ user }`) para que la consumas.
*   **Uso Ideal:** Actions que son "stateful" o "user-aware" (ej. "Borrar mi cuenta", "Crear post (author=me)", "Logs de auditoría").
*   **Ventaja:** Eliminan boilerplate repetitivo. Sin ellos, tendrías que llamar a `validateSession` y luego extraer `user.id` manualmente en cada función.

## 3. Comparación de Código

Sin esta dualidad, tendríamos dos escenarios peores:

**Escenario 1: Solo Guards (Código Repetitivo)**
Si quisieras contexto, tendrías que repetir la extracción siempre.
```typescript
// Malo: Boilerplate
export async function createPost() {
  const session = await auth.api.getSession(); // 1. Get session
  if (!session) throw new Error("401");        // 2. Validate
  if (session.user.role !== "admin") throw...  // 3. Check role
  
  // Lógica real empieza línea 5
  db.post.create({ authorId: session.user.id }); 
}
```

**Escenario 2: Solo Wrappers (Overhead Innecesario)**
Si quisieras solo validar, tendrías anidación innecesaria.
```typescript
// Malo: Callback hell para algo simple
export async function globalConfigUpdate() {
  return adminAction(async ({ user }) => { // 1. Inyecta user (NO SE USA)
      // 2. Nivel de indentación extra
      db.config.update(...) 
  });
}
```

## 4. Veredicto: El "Why" Arquitectónico

Mantener ambos sistemas es **correcto** porque resuelven problemas distintos en diferentes capas de la aplicación:

1.  **Guards**: Capa de **Infraestructura de Seguridad**. Son los ladrillos básicos.
2.  **Wrappers**: Capa de **Utilidad de Aplicación**. Son patrones de diseño para desarrolladores (DX).

### Recomendación de Uso (La Regla de Oro)

1.  **Prioriza Guards (`validateX`)**: Úsalos por defecto. Son más simples, lineales y fáciles de leer. (KISS Principle).
2.  **Escala a Wrappers (`xAction`)**: Úsalos **SOLO** cuando escribas `const user = session.user` en tu código. Si necesitas al usuario, usa el wrapper. Si no, usa el guard.

### Diagrama Mental
> "¿Necesito el ID o Role del usuario **DENTRO** de mi query de base de datos o lógica if/else?"
>
> *   **SÍ** -> Usa `adminAction(({ user }) => ...)`
> *   **NO** -> Usa `await validateAdmin();`
