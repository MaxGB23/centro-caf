### 🚦 Guía de Decisión (Cuándo usar qué)

| Tipo de Error | Recomendación | Ejemplo |
| :--- | :--- | :--- |
| **Error de Servidor (Server Action)** | **SIEMPRE Centralizar** | `APP_ERROR_CODES.USER_ALREADY_EXISTS` |
| **Validación de Dominio** | **SIEMPRE Centralizar** | `APP_ERROR_CODES.MAX_SESSIONS_REACHED` |
| **Validación UI Local** | **String Hardcodeado** | `toast.error("Las contraseñas no coinciden")` |
| **Feedback UI (Éxito)** | **String Hardcodeado** | `toast.success("Perfil actualizado")` |

### 📝 Conclusión para este Proyecto
Para feedback puramente visual en componentes de cliente (Client Components), **es aceptable usar strings directos** si ese error no proviene del backend. No sobre-compliquemos la UI.

