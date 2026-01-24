
# 🔐 Análisis: authClient (Cliente) vs auth.api (Servidor) para Login

## 🚩 Contexto del Problema
Actualmente, el inicio de sesión se realiza en el lado del cliente utilizando el SDK de Better Auth:

```typescript
// src/app/(auth)/login/login-form.tsx
const { error } = await authClient.signIn.email({
  email,
  password,
  rememberMe,
});
```

La duda es si es preferible mover esta lógica a una **Server Action** utilizando `auth.api.signInEmail()`.

---

## 📊 Comparativa de Estrategias

### 1. En el Cliente (`authClient.signIn.email`) - *Implementación Actual*

**Pros:**
- **Simplicidad**: El SDK de Better Auth gestiona automáticamente las cookies, el estado de la sesión y la sincronización entre pestañas.
- **Menor Latencia**: Se realiza una sola petición directa al endpoint de autenticación.
- **Redirecciones Automáticas**: El SDK está diseñado para manejar flujos de redirección post-login de forma nativa.
- **Seguridad**: Los tokens y la persistencia de la sesión son manejados siguiendo las mejores prácticas de la librería.

**Contras:**
- **Control**: Tienes menos control sobre el proceso exacto de la petición HTTP (está encapsulado por el SDK).
- **Lógica Adicional**: Si necesitas realizar operaciones extra en la base de datos *exactamente al mismo tiempo* que el login (como registrar un log de auditoría personalizado), debes hacerlo en un paso separado o mediante hooks/plugins de Better Auth.

### 2. En el Servidor (`auth.api.signInEmail` vía Server Action)

**Pros:**
- **Control Total**: Puedes envolver el login en una lógica de servidor más compleja (ej: verificar estados adicionales en la DB antes de permitir el acceso).
- **Ocultamiento de Endpoints**: La URL real del servicio de auth no es directamente visible desde el inspector de red como una petición de "login" (aunque esto es seguridad por oscuridad).

**Contras:**
- **Gestión de Sesión Manual**: Al autenticar desde el servidor, debes asegurarte de que las cookies de sesión se propaguen correctamente de vuelta al cliente. Si bien Better Auth lo facilita, es más propenso a errores que el SDK de cliente.
- **Mayor Complejidad**: Requiere crear una Server Action adicional y gestionar el estado del formulario manualmente.

---

## 💸 Impacto en Free Tier (PaaS & DB)

### 🚀 PaaS (Vercel / Netlify)
- **Implementación Actual (Client)**: Consume 1 ejecución de una API Route (el handler de Better Auth).
- **Implementación Server Action**: Consume 1 ejecución de una Server Action, la cual internamente llama a la lógica de Better Auth. El tiempo de ejecución (compute time) puede ser ligeramente superior debido a la capa adicional de Next.js, pero la diferencia es despreciable para volúmenes bajos.

### 🗄️ Base de Datos (Neon / PlanetScale)
- **Impacto**: **Idéntico**. En ambos casos, Better Auth realiza las mismas consultas: buscar el usuario por email y verificar el hash de la contraseña en la tabla `account`. No hay ahorro de lecturas/escrituras en la DB al moverlo al servidor.

---

## 🎯 Recomendación Final

**Es CORRECTO y PREFERIBLE usar `authClient` en el cliente para el formulario de login.**

### ¿Por qué?
1.  **Estándar de la Librería**: Better Auth recomienda el uso del `authClient` para componentes de React/Next.js por su capacidad de sincronizar el estado de la sesión (`useSession`).
2.  **Mantenibilidad**: Tu implementación actual es limpia y utiliza `mapAuthError` y `authToasts` correctamente, lo cual es fácil de mantener.
3.  **Experiencia de Usuario (UX)**: El manejo de estados de carga y errores desde el cliente evita "saltos" innecesarios y permite una UI más reactiva.

**¿Cuándo cambiar a Server-side?**
Solo si el flujo de negocio requiere que el login sea una consecuencia de una acción más grande que *requiera* ser atómica en el servidor y que no se pueda resolver con hooks de Better Auth. Para un login estándar, el cliente es la mejor opción.
