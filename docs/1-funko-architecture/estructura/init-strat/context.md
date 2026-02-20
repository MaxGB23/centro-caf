# Contexto del Sistema de Paquetes

## ⏪ El "Antes": Arquitectura Basada en Constantes
En las etapas iniciales del proyecto, la gestión de paquetes de sesiones era estática. Toda la lógica de negocio, precios y límites de sesiones dependía de un archivo centralizado de constantes (`src/shared/constants/packages.ts`).

### Características del Sistema Legacy:
- **Enum Estricto:** Los tipos de paquetes estaban definidos por un Enum de Prisma (`S1`, `S5`, `S10`, `S15`, `S20`).
- **Configuración en Código:** Los nombres, costos y sesiones estaban "hardcoded" en un objeto `PACKAGE_CONFIG`.
- **Precios Fijos:** En el frontend, al seleccionar un tipo de paquete, el costo se autocompletaba y bloqueaba según la constante.
- **Mantenimiento Técnico:** Cualquier cambio en el precio de una sesión o la creación de una nueva oferta requería una modificación en el código fuente y un nuevo despliegue a producción.

### Problemas Detectados:
1. **Rigidez Operativa:** El administrador no podía ajustar precios ante la inflación o crear promociones temporales sin intervención de un desarrollador.
2. **Inconsistencia de Datos:** Si un precio cambiaba en la constante, los paquetes históricos vendidos anteriormente podían mostrar información incorrecta si no se manejaba con cuidado (ya que el código siempre leía el valor *actual* de la constante).
3. **Escalabilidad Limitada:** Agregar un nuevo tipo de paquete implicaba modificar el Schema de la base de datos (Enum), las constantes de TypeScript y los selectores del frontend.

---

## ⏩ El "Después": Paquetes Dinámicos y Flexibilidad
El proyecto evolucionó hacia una arquitectura basada en base de datos (`PackageDefinition`), permitiendo una gestión dinámica total desde el panel de administración.

### Mejoras Implementadas:
- **Gestión Administrativa:** El admin puede crear nuevos tipos de paquetes (ej: `S12`, `PROMO_MARZO`) directamente desde la UI.
- **Inyección de Dependencias:** Los componentes ya no importan constantes; en su lugar, reciben las definiciones desde una caché optimizada (`unstable_cache`).
- **Inmutabilidad de Sesiones:** Se mantiene la regla de que un código (ID) define el cupo, pero el precio y el nombre pueden evolucionar o archivarse (Soft Delete).
- **Consistencia Histórica:** Al desligarse de los Enums, el sistema puede manejar cualquier identificador de paquete, preservando la integridad de lo que el cliente compró originalmente.

---

## 📊 Antes vs Después: Resumen

| Característica | Arquitectura Legacy (Antes) | Arquitectura Dinámica (Después) |
| :--- | :--- | :--- |
| **Fuente de Verdad** | Código (`constants/packages.ts`) | Base de Datos (`package_definitions`) |
| **Cambio de Precios** | Requiere Deploy | Instantáneo vía Admin Panel |
| **Nuevos Paquetes** | Modificación de Schema (Enum) | Formulario en UI |
| **Selección en UI** | Valores por defecto del código | Datos vivos de la DB |
| **Validación de Cupo** | Basada en constante estática | Comparación dinámica con definición |
