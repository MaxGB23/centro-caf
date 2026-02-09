# 🚀 Mejoras Futuras: Arquitectura de Paquetes Dinámicos

Este documento registra características y refactorizaciones identificadas durante la implementación de paquetes dinámicos pero catalogadas como "fuera de alcance" para la Fase 5, a ser implementadas en iteraciones futuras.

## 1. 🛡️ Protección de Integridad de Datos (Soft Delete & Field Locking)

**Contexto:**
Actualmente, los paquetes pueden ser editados en sus campos críticos (sesiones, precio) incluso después de haber sido vendidos. Esto podría generar inconsistencias históricas. Además, la funcionalidad de "Eliminar" debería ser un borrado lógico para mantener la integridad referencial.

**Requerimientos:**
- [Ya implementado pero revisar] **Bloqueo de Edición:** Una vez que un `PackageDefinition` ha sido asignado a al menos un cliente (o tiene `ClientPackage` asociados), los campos `sessions` e `id` (código) deben ser inmutables.
- [ ] **Soft Delete:** Implementar un mecanismo de "Archivado" en lugar de eliminación física.
    - Cambiar el estado a `Archivado` o `Inactivo`.
    - Ocultar paquetes archivados de la lista de selección para nuevos clientes.
    - Mantener la visibilidad en historiales de clientes existentes.

Permitir eliminado, ya que no se quiere basura, solo advertir si el paquete ya está asociado a un cliente. Si es el caso evitar el eliminado y mostrar un modal mencionando el por qué no se puede eliminar.


