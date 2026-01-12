# Problema de Sincronización en Historial de Cliente

## Descripción del Problema
En la vista de detalle del cliente (`src/modules/clients/components/client-history.tsx`), se presentan dos interacciones conflictivas:

1. **Filtrado por Paquete**: Un selector en la cabecera permite filtrar pagos y sesiones por paquete.
2. **Mostrar Todo el Historial**: Un botón al final de las listas (`SessionsList`, `PaymentsList`) carga el historial completo desde el servidor.

**Síntomas observados:**
- Al cambiar el filtro de paquete, las listas no se actualizan visualmente si ya se han cargado datos o si el componente ya se montó.
- Al editar o eliminar un pago/sesión, la página no refresca los datos mostrados, aunque la acción del servidor (`revalidatePath`) se ejecute correctamente.

## Causa Raíz

### 1. Patrón "Props in State" (Desincronización)
Los componentes `PaymentsList` y `SessionsList` inicializan su estado local (`useState`) usando las `props` recibidas del padre solo durante el montaje:

```tsx
// src/modules/payments/components/payments-list.tsx
export function PaymentsList({ payments: initialPayments, ... }) {
  // ❌ Esto solo se ejecuta una vez. Si initialPayments cambia, 'payments' no se entera.
  const [payments, setPayments] = useState(initialPayments);
  ...
}
```

Cuando el componente padre (`ClientHistory`) filtra los datos y pasa un nuevo array `filteredPayments`, o cuando `revalidatePath` envía nuevas props tras una edición, el componente hijo **ignora** estos cambios porque su estado local no se actualiza automáticamente.

### 2. Fragmentación de l Propiedad de los Datos
- **Filtrado:** Vive en el Padre (`ClientHistory`).
- **Data Completa ("Mostrar todo"):** Vive en el Hijo (`SessionsList` / `PaymentsList`).

El padre no puede filtrar los datos completos porque "no sabe" que el hijo ha cargado más datos. Al mismo tiempo, el hijo, al gestionar su propio estado para soportar "Mostrar todo", se desconecta del ciclo de vida de datos del padre.

## Propuesta de Solución

### Solución A: Sincronización (Fix Inmediato)
Implementar un `useEffect` en los componentes hijos para sincronizar el estado local cuando las props cambian.

```tsx
// En PaymentsList y SessionsList
useEffect(() => {
  setPayments(initialPayments);
}, [initialPayments]);
```

**Pros:**
- Soluciona el problema de que los filtros y las ediciones no se reflejen.
**Contras:**
- Si el usuario tiene "Mostrar todo" activo y cambia un filtro o edita algo, el estado se "reseteará" a la vista inicial (paginada) que envía el servidor.

### Solución B: Elevación de Estado (Refactor Arquitectónico Recomendado)
Mover la lógica de "Mostrar todo" y el almacenamiento de datos al componente padre logicamente superior o usar un gestor de estado.

1. `ClientHistory` debería manejar el estado `allPayments` / `allSessions`.
2. `ClientHistory` debería exponer la función `loadFullHistory`.
3. El filtrado se aplicaría sobre este estado centralizado en `ClientHistory`.
4. `PaymentsList` y `SessionsList` pasarían a ser componentes puramente presentacionales (stateless) que solo renderizan lo que reciben por props.

**Flujo:**
`Page` -> `ClientHistory` (Maneja estado y merge de data inicial + fetch client-side) -> `PaymentsList` (Solo pinta).

---

**Acción Recomendada Inmediata:**
Aplicar la **Solución A** para corregir los bugs funcionales, asumiendo el trade-off de UX (reseteo de vista expandida al editar), ya que asegura la integridad de los datos mostrados.
