---
trigger: model_decision
description: Apply when handling user-facing errors or toasts, especially in authentication flows. Helps decide when to centralize error mapping or keep handling local. Skip for trivial or one-off error handling.
---

## Error Handling & Toast Ownership

- La validación y el mapeo de errores deben vivir cerca del dominio que los define.
- Solo se permite centralizar errores y toasts cuando:
  - El dominio es pequeño y cerrado (ej. autenticación).
  - Los errores son reutilizados en múltiples vistas.
  - El copy debe ser consistente a nivel aplicación.

### Autenticación
- Los errores de auth deben mapearse mediante un helper dedicado (`mapAuthError`).
- Los toasts de auth deben centralizarse (`authToasts`).
- Los componentes de auth NO deben conocer códigos de error internos.

### CRUDs
- Los errores de CRUD deben manejarse localmente en el componente o acción.
- NO crear helpers genéricos de errores/toasts para CRUDs sin repetición real.
- Abstraer solo cuando el mismo mensaje o flujo se repite 3+ veces.
