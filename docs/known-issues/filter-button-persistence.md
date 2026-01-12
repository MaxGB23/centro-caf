# Persistencia del Botón "Mostrar todo el historial" al Filtrar

## Descripción del Problema
Cuando el usuario visualiza el historial de un cliente:
1.  Entra a la vista con el filtro en **"Todos los paquetes"**. Si existen registros en páginas posteriores (no cargados inicialmente), aparece el botón **"Mostrar todo el historial"**.
2.  El usuario cambia el filtro a un **Paquete específico** (ej. "S1 - 2024").
3.  Aunque este paquete específico tenga pocos registros (ej. 3) y todos estén ya visibles en la primera página cargada, el botón **"Mostrar todo el historial" sigue visible**.

Esto puede causar confusión, ya que el usuario podría pensar que hay más registros de ese paquete ocultos, pero al hacer clic, simplemente se carga el resto del historial global (de otros paquetes) sin añadir información relevante para el filtro actual.

## Causa Técnica
La lógica que controla la visibilidad del botón depende exclusivamente del estado de paginación global (del conjunto "Todos"):

```typescript
// src/modules/clients/components/client-history.tsx
const showLoadMorePayments = !isPaymentsExpanded && initialHasMorePayments;
```

El filtrado actual (`filteredPayments`) se realiza **del lado del cliente (Client-Side)** sobre los datos que ya se tienen en memoria (`payments`).
- El componente "sabe" que hay más registros en el servidor (`initialHasMorePayments = true`).
- El componente **NO sabe** a qué paquetes pertenecen esos registros no cargados.

Por tanto, el sistema mantiene el botón visible por seguridad: existe la posibilidad de que en la página 2 o 3 se encuentre un pago perdido del paquete seleccionado. Ocultar el botón podría impedir al usuario acceder a esos datos.

## Soluciones Propuestas

### Solución A: Filtrado en Servidor (Server-Side Filtering) - **Recomendada para UX**
Cambiar la estrategia de filtrado para que no sea local.
- Al cambiar el select de "Filtrar por paquete", invocar una Server Action (o cambiar SearchParams) que traiga solo los pagos de ese paquete (`where: { packageId: ... }`).
- Esto devolvería un `hasMore` específico para ese filtro. Si es `false`, el botón no aparecería.

**Pros:** Precisión total en la UI.
**Contras:** Mayor latencia al filtrar (requiere request).

### Solución B: Metadatos de Conteo (Counts Metadata)
Al cargar el cliente, traer un objeto con los totales por paquete.
- Ejemplo: `counts = { "pkg_123": 5, "pkg_456": 20 }`.
- Comparar `filteredPayments.length` vs `counts[selectedFilterId]`.
- Mostrar el botón solo si `<`.

**Pros:** UX rápida (filtrado local).
**Contras:** Requiere consultas extra (`count`) en la carga inicial o queries complejas.

### Solución C: Clarificación de UX (Texto Informativo)
Mantener la lógica actual pero cambiar el texto o añadir un indicador.
- Cambiar texto a: "Cargar historial completo (Global)".
- Añadir un tooltip: "Hay registros antiguos de otros paquetes que no se han cargado".

**Pros:** Implementación inmediata ("Quick Win").
**Contras:** No resuelve la confusión de fondo si el usuario busca algo específico.

---
**Conclusión:**
El comportamiento actual es técnicamente correcto (evita falsos negativos de "no hay más datos"), pero confuso. La **Solución A** es la más robusta si la precisión es prioritaria, mientras que la **Solución C** es aceptable como parche rápido.
