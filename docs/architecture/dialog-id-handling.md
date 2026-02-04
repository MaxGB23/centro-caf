# Manejo de IDs en Diálogos (Creation & Actions)

Este documento define la estrategia para manejar identificadores (IDs) en componentes de diálogo, asegurando consistencia entre contextos de "Tabla" (Row) y "Vistas de Resumen" (Summary).

---

🧠 Regla mental:
Si un diálogo no puede funcionar sin un ID → ese ID es obligatorio.

## 🛑 El Problema

Los diálogos de creación (ej. `CreatePaymentDialog`, `CreateSessionDialog`) a menudo requieren un ID de entidad padre (ej. `packageId`).

Tenemos dos contextos de uso principales:
1.  **Contexto de Tabla (Rows)**: El diálogo se renderiza por fila. El ID del padre **siempre existe**.
2.  **Contexto de Resumen/Acceso Directo**: El diálogo se invoca desde un panel general (ej. `ClientSummary`). El ID del padre (ej. `activePackage`) **puede no existir** (ser `null` o `undefined`).

¿Cómo definimos las props del diálogo? ¿`string` (estricto) o `string | null` (flexible)?

---

## ✅ La Solución: Props Estrictas + Co-ubicación

**Regla de Oro:**
> Los diálogos que dependen de un objeto o ID para funcionar deben definir sus props como **Obligatorias**.

### Estrategia por Tipo de Acción (Fase 5 Refactor)

A partir de la refactorización de arquitectura UI, diferenciamos la rigidez según el impacto de la acción:

#### 1. Diálogos de Edición (`EditXXDialog`)
*   **Contrato:** Objeto obligatorio (ej. `payment: PaymentRow`). No se permite `null`.
*   **Justificación:** Elimina la "programación defensiva". No necesitamos `if (!item)` dentro del diálogo ni valores de relleno (*dummy defaults*). Como el diálogo está co-ubicado en la fila de la tabla (`Actions`), el objeto está garantizado.
*   **Beneficio:** Código más limpio, reset de formularios más simple y tipado 100% seguro.

#### 2. Diálogos de Creación (`CreateXXDialog`)
*   **Contrato:** ID padre obligatorio o condicional (ej. `packageId: string`).
*   **Justificación:** El diálogo de creación suele invitarse desde un contexto externo (una página de cliente o un resumen). Validamos el ID padre en el `onSubmit` como última línea de defensa por si el contexto cambió o se perdió.

#### 3. Diálogos de Borrado (`DeleteXXDialog`)
*   **Contrato:** ID obligatorio, pero con **Validación Defensiva** interna.
*   **Justificación:** Al ser una operación destructiva, mantenemos un `if (!id) return;` dentro del diálogo.
*   **Visión a futuro:** Prepara el sistema para "Selección Múltiple". Si el día de mañana se permite borrar varios elementos, el origen de los IDs será un array dinámico (estado volátil), por lo que la validación extra actúa como un "cinturón de seguridad" necesario.

---

## 🚫 Anti-Patrones a Evitar

### 1. Props Laxas ("Null Pollution") en Edición

```typescript
// ❌ Incorrecto: Ensucia el diálogo con lógica de "no hay objeto"
interface EditPaymentDialogProps {
  payment: PaymentRow | null; 
}

function EditPaymentDialog({ payment }: Props) {
  // El diálogo tiene que gestionar defaults para el caso null
  const defaults = payment ? getDefaults(payment) : dummyDefaults; 
  // ...
}
```

### 2. Coerción Insegura

```typescript
// ❌ Incorrecto: Puede fallar en runtime o enviar datos inválidos
<EditPaymentDialog 
  payment={selectedPayment!} // El uso de '!' es un olor de código (code smell)
/>
```

---

## 📊 Resumen de Implementación

| Tipo de Diálogo | Prop Requerida | Validación Interna (`if !id`) | Justificación |
| :--- | :--- | :--- | :--- |
| **Creación** | ID Padre | ✅ Sí | Contexto externo volátil. |
| **Edición** | Objeto Entidad | ❌ No | Co-ubicado en Row; evita código muerto. |
| **Borrado** | ID Entidad | ✅ Sí | Operación destructiva y futuro Multi-Select. |

---

## 🧠 Filosofía de Mantenimiento

Si un componente de UI empieza a llenarse de `if (!prop) return null`, es una señal de que la **responsabilidad de validación** debe subir al componente padre. El diálogo debe ser una "función pura" de sus props: si tiene los datos, los muestra; si no, el padre no debería ni llamarlo.
