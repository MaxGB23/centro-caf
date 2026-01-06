# Auditoría de Seguridad - Centro CAF Acámbaro

Fecha: 05 de Enero de 2026
Estado: Revisión Inicial

## Resumen Ejecutivo

El análisis del código fuente revela **vulnerabilidades críticas** relacionadas principalmente con la ausencia de verificaciones de sesión en el lado del servidor y en las Server Actions. Actualmente, la aplicación carece de una capa de middleware de seguridad robusta, lo que potencialmente expone rutas protegidas y lógica de negocio (creación/modificación de datos) a usuarios no autenticados.

El uso de `prisma.$queryRawUnsafe` para analíticas presenta un riesgo controlado pero que requiere atención. La arquitectura de base de datos sugiere un modelo de "Acceso Compartido" (Single Tenant) donde todos los usuarios autenticados pueden ver todos los clientes, lo cual es aceptable bajo ese contexto pero debe ser documentado como una decisión de diseño.

---

## Hallazgos y Resultados

### 1. Autenticación Global y Protección de Rutas
**Nivel de Riesgo**: 🔴 **ALTO**

**Descripción**:
No se detectó un archivo `middleware.ts` en la raíz del proyecto ni validaciones de sesión (`await auth()`) en los archivos `layout.tsx` principales del dashboard.
Aunque la interfaz de usuario (`AppSidebar`) utiliza `authClient.useSession()` para mostrar datos del usuario, esto es solo una validación visual (cliente) y no impide que un atacante acceda directamente a las rutas o APIs si conoce la URL.

**Impacto**:
- Acceso no autorizado a `/dashboard` y sus sub-rutas.
- Fuga de información sensible visible en Server Components.

**Recomendación**:
- Implementar `middleware.ts` usando `better-auth` para proteger todas las rutas bajo `/dashboard/*`.
- Como defensa en profundidad, validar la sesión en el `layout.tsx` del dashboard o usar `redirect` si no hay sesión.

### 2. Server Actions Desprotegidas
**Nivel de Riesgo**: 🔴 **ALTO**

**Descripción**:
Las Server Actions analizadas (ej: `createClient` en `src/modules/clients/actions/create-client.ts`, `createPackage`) **no realizan ninguna validación de sesión** antes de ejecutar operaciones de base de datos.
Al ser endpoints públicos generados por Next.js, cualquier persona puede enviar una petición POST a estas acciones sin estar logueada.

**Evidencia**:
```typescript
// src/modules/clients/actions/create-client.ts
export async function createClient(data: z.infer<typeof createClientSchema>) {
  // Falta validación de sesión aquí
  const result = createClientSchema.safeParse(data);
  // ... escribe en DB directamente
}
```

**Impacto**:
- Creación, modificación o eliminación de datos por atacantes externos.
- Spam o corrupción de base de datos.

**Recomendación**:
- Agregar verificación de sesión al inicio de **CADA** Server Action.
```typescript
const session = await auth.api.getSession({ headers: await headers() });
if (!session) throw new Error("Unauthorized");
```

### 3. Uso de `prisma.$queryRawUnsafe`
**Nivel de Riesgo**: 🟠 **MEDIO**

**Descripción**:
En `src/modules/clients/queries/get-analytics-data.ts` se utiliza `$queryRawUnsafe`. Si bien actualmente la construcción del query parece controlada por lógica de código (literales duros para proyecciones de fecha) y parámetros (`$1`, `$2`), el uso de la variante `Unsafe` y la concatenación de strings (`${dateProjectionSession}`) es intrínsecamente riesgoso si el código se modifica en el futuro.

**Impacto**:
- Riesgo latente de SQL Injection si se introducen variables de usuario en las proyecciones de fecha.

**Recomendación**:
- Refactorizar para usar `Prisma.sql` (template tag) si es posible para las partes dinámicas, o documentar estrictamente los valores permitidos.
- Mantener la validación estricta de los inputs `grouping` para asegurar que solo valores seguros ("week", "month") toquen el query.

### 4. Modelo de Autorización (Tenancy)
**Nivel de Riesgo**: 🟢 **BAJO / INFO**

**Descripción**:
El modelo de datos (`prisma/schema.prisma`) no vincula `Client` o `Payment` con un `userId` específico. Esto implica que **todos los usuarios del sistema comparten la misma base de datos de pacientes**.
Server Actions como `createPackage` aceptan un `clientId` desde el cliente sin verificar si el usuario actual tiene "permiso" sobre ese cliente.

**Impacto**:
- Si la aplicación se expande a ser multi-tenant (SaaS para múltiples clínicas), esto será una vulnerabilidad crítica de IDOR.
- En el contexto actual (Clínica Única, usuarios staff), es un comportamiento aceptable.

**Recomendación**:
- Confirmar que este es el comportamiento deseado. Si es así, documentar que "Cualquier usuario autenticado es administrador de todos los datos".

---

## Tabla de Resumen de Archivos Afectados

| Archivo / Módulo | Vulnerabilidad | Riesgo | Acción Sugerida |
|------------------|----------------|--------|-----------------|
| `middleware.ts` (faltante) | Protección de rutas | 🔴 Alto | Crear middleware |
| `src/modules/clients/actions/*.ts` | Falta auth check | 🔴 Alto | Agregar `await auth()` |
| `src/modules/packages/actions/*.ts` | Falta auth check | 🔴 Alto | Agregar `await auth()` |
| `src/modules/clients/queries/get-analytics-data.ts` | queryRawUnsafe | 🟠 Medio | Revisar/Refactorizar |
| `prisma/schema.prisma` | Modelo Global | 🟢 Bajo | Validar arquitectura |

## Conclusión
La aplicación requiere una intervención inmediata en la capa de seguridad. La prioridad número uno es asegurar que ninguna operación de escritura (Server Actions) ni lectura de rutas protegidas pueda ejecutarse sin una sesión válida. La arquitectura actual confía implícitamente en que el usuario "no encontrará" las rutas, lo cual no es seguridad real.
