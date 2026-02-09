# 🚀 Mejoras Futuras: Arquitectura de Paquetes Dinámicos

Este documento registra características y refactorizaciones identificadas durante la implementación de paquetes dinámicos pero catalogadas como "fuera de alcance" para la Fase 5, a ser implementadas en iteraciones futuras.

## 1. 🛡️ Protección de Integridad de Datos (Soft Delete & Field Locking)

**Contexto:**
Actualmente, los paquetes pueden ser editados en sus campos críticos (sesiones, precio) incluso después de haber sido vendidos. Esto podría generar inconsistencias históricas. Además, la funcionalidad de "Eliminar" debería ser un borrado lógico para mantener la integridad referencial.

**Requerimientos:**
- [ ] **Bloqueo de Edición:** Una vez que un `PackageDefinition` ha sido asignado a al menos un cliente (o tiene `ClientPackage` asociados), los campos `sessions` e `id` (código) deben ser inmutables.
- [ ] **Soft Delete:** Implementar un mecanismo de "Archivado" en lugar de eliminación física.
    - Cambiar el estado a `Archivado` o `Inactivo`.
    - Ocultar paquetes archivados de la lista de selección para nuevos clientes.
    - Mantener la visibilidad en historiales de clientes existentes.

## 2. 🚦 Gestión Avanzada de Estados

**Contexto:**
El estado actual es binario (Activo/Inactivo). Se podría beneficiar de un flujo más rico.

**Ideas:**
- [ ] **Estado "Legacy":** Para paquetes que ya no se venden pero que aún tienen clientes activos terminando sus sesiones.
- [ ] **Promociones Temporales:** Paquetes que solo aparecen en el select durante ciertas fechas.

## 3. 📊 Reportes Específicos por Tipo de Paquete

**Contexto:**
Con ids dinámicos, los reportes hardcodeados ya no funcionan.

**Requerimientos:**
- [ ] **Desglose de Ingresos por Tipo:** Un gráfico o tabla que agrupe `ClientPackage` por `packageDefinitionId` y sume los ingresos.
- [ ] **Popularidad:** Ranking de paquetes más vendidos en el último mes.
