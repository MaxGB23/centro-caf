# 🛡️ Validación en Frontend vs. Backend: Estrategia de Identificadores

Este documento explica las ventajas de validar datos en diferentes capas y la estrategia adoptada en este proyecto para manejar identificadores (IDs) de manera segura y eficiente.

---

## 1. Validación en Frontend (UI / Dialogs)

Es la validación que ocurre en el navegador, generalmente usando **Zod + React Hook Form**.

### ✅ Ventajas
- **Feedback inmediato:** El usuario ve los errores al instante sin esperar una respuesta del servidor.
- **Mejor UX:** Evita envíos de formularios innecesarios.
- **Reducción de carga:** El servidor no procesa peticiones que sabemos que fallarán (ej: un campo obligatorio vacío).

### ❌ Desventajas / Riesgos
- **Seguridad nula:** Nunca debe ser la única validación. Cualquier usuario con conocimientos técnicos puede saltarse el frontend.
- **Fricción con campos ocultos:** Validar IDs (como `clientId`) dentro del objeto de Zod del formulario puede causar errores difíciles de debuggear si el valor no se sincroniza correctamente con la UI.

---

## 2. Validación en Backend (Server Actions)

Es la validación que ocurre en el servidor antes de tocar la base de datos.

### ✅ Ventajas
- **Última palabra (Autoridad):** Es la única validación que garantiza la integridad de los datos.
- **Seguridad total:** Protege contra manipulación de peticiones (ej: intentar borrar un recurso que no te pertenece).
- **Lógica de Negocio Compleja:** Puede consultar la base de datos para verificar estados que el frontend no conoce.

### ❌ Desventajas
- **Latencia:** Requiere un viaje de ida y vuelta (round-trip) al servidor.

---

## 3. Obtención de IDs: Estrategia por Contexto de Operación

No todas las operaciones son iguales. La estrategia de obtención de IDs varía dependiendo de si estamos creando un nuevo registro o modificando uno existente.

### A. Contexto: Edición o Eliminación (UPDATE / DELETE)
**Estrategia: Inferencia desde la Base de Datos (Source of Truth)**

Cuando editamos un recurso (ej: `Payment`), ya tenemos su ID único (`paymentId`). No necesitamos que el frontend nos diga a qué cliente pertenece; la base de datos ya lo sabe.

**Flujo Recomendado:**
1. **Input:** El Server Action recibe solo `{ id: "..." }` y los datos a cambiar.
2. **Consulta:** Buscamos el registro en la DB:
   ```typescript
   const payment = await prisma.payment.findUnique({
     where: { id },
     include: { package: { include: { client: true } } } // Obtenemos relaciones aquí
   });
   ```
3. **Validación:** Si no existe, lanzamos error 404.
4. **Operación:** Usamos los datos obtenidos de `payment` (como `payment.package.clientId`) para cualquier lógica de negocio o revalidación de paths.

**Beneficios:**
- **Seguridad:** Es imposible cambiar el `clientId` de un pago inyectando un ID falso en el formulario, porque el backend ignora el input del formulario y usa la relación real.
- **Simplicidad:** El DTO de actualización se mantiene limpio.

### B. Contexto: Creación (CREATE)
**Estrategia: Validación de Existencia (Parent ID)**

Cuando creamos un recurso, este aún no existe, por lo que *necesitamos* que el frontend nos proporcione el ID del padre (ej: `clientId` o `packageId`).

**Flujo Recomendado:**
1. **Input:** El Server Action recibe `{ parentId: "...", data: ... }`.
2. **Validación de Existencia (CRÍTICO):** Antes de crear, verificamos que el padre exista y sea válido.
   ```typescript
   const parentPackage = await prisma.package.findUnique({ where: { id: parentId } });
   if (!parentPackage) throw new Error("EntityNotFound");
   ```
3. **Operación:** Creamos el registro vinculándolo al `parentId` validado.

### ❓ ¿Por qué mantenemos el ID en frontend para CREATE?

Podría surgir la duda: *"Si eliminamos los IDs del frontend para Update/Delete por seguridad, ¿por qué no hacerlo para Create?"*

La respuesta es que **es físicamente imposible inferir la relación en Create**:
1.  **Inexistencia:** El registro nuevo (ej: el Pago) no existe en la DB. No tiene ID propio ni relaciones guardadas.
2.  **Contexto Necesario:** El servidor necesita saber *"a quién"* pertenece este nuevo dato. Ese contexto solo lo tiene el usuario (que está viendo la pantalla del Cliente X) y por ende, el frontend.
3.  **Seguridad Diferente:**
    *   En **Update**, el riesgo es cambiar la relación de algo que ya existe (ej: mover un pago de Cliente A a Cliente B).
    *   En **Create**, el riesgo es crear basura para un cliente ajeno. Esto se mitiga validando que el usuario tenga permisos sobre el `parentId` enviado.

Por tanto, en `CREATE`, el `parentId` es un **dato de entrada obligatorio**, no una relación inferida.

---

## 4. Resumen de Reglas de Validación

Para aplicar esta estrategia en el módulo `payments` (y escalar al resto del sistema), sigue estas reglas:

| Tipo de Acción | ¿Frontend envía ParentID? | Responsabilidad del Backend |
| :--- | :--- | :--- |
| **CREATE** | **SÍ** (ej: `packageId`) | 1. **Verificar que `packageId` existe**.<br>2. Crear el registro. |
| **UPDATE** | **NO** (Ignorarlo si llega) | 1. Buscar por `id` del registro.<br>2. **Leer `packageId` de la DB** (incluyendo relaciones).<br>3. Validar lógica de negocio con ese dato real. |
| **DELETE** | **NO** | 1. Buscar por `id`.<br>2. Leer relaciones (si se necesitan para revalidar paths).<br>3. Eliminar. |

---

## Conclusión

La validación debe ser **híbrida pero paranoica**:
1. **Frontend:** UX pura. "Este campo es requerido", "Esto debe ser un número positivo".
2. **Backend:** Integridad y Seguridad. "Este ID de pago realmente pertenece a este cliente", "Este paquete existe antes de asignarle un pago".

Al probar esto en el módulo `payments`, el objetivo es limpiar los formularios de edición de campos `hidden` innecesarios y confiar plenamente en las relaciones de `Prisma` para determinar la jerarquía de los datos.

### 🏆 ¿Por qué elegimos esta arquitectura?

Esta decisión no es solo estética, responde a problemas críticos de seguridad y mantenibilidad:

1.  **Defensa en Profundidad (Security by Design):**
    *   Los campos `hidden` en un formulario son triviales de manipular con "Inspect Element". Si confiamos en ellos para decidir a qué cliente pertenece un pago, somos vulnerables a ataques de **IDOR** (Insecure Direct Object References).
    *   Al ignorar el input del cliente y consultar la DB, **eliminamos** vector de ataque completo.

2.  **Consistencia de Datos (Source of Truth):**
    *   La base de datos es la única fuente de verdad sobre las relaciones.
    *   *Ejemplo:* Un pago *ya* pertenece a un paquete. No tiene sentido que el frontend nos "recuerde" esa relación en cada update. Si el frontend se desincroniza y envía un ID erróneo, podríamos corromper los datos. Consultar la DB evita inconsistencias.

3.  **Simplificación del Frontend:**
    *   Reducimos la "complejidad accidental" en los componentes de React. Ya no es necesario hacer *prop drilling* de `clientId` o `packageId` a través de modales de edición, ni mantener esos estados en contextos.
    *   Los formularios se vuelven puros: solo manejan los datos que el usuario realmente puede editar.

4.  **Resiliencia a Cambios:**
    *   Si mañana cambia la estructura de relaciones (ej: pagos ahora pertenecen a una "Factura" intermedia), solo actualizamos la consulta `prisma.findUnique` en el backend. El frontend de edición de pago ni se entera, porque nunca tuvo la responsabilidad de manejar esa jerarquía.
