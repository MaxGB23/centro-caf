# Mapa de Rutas y Funcionalidades (Feature Map)

Este documento detalla todas las rutas principales de la aplicación, mapeando qué **Feature Slice** las alimenta y cuáles son las funcionalidades clave disponibles para el usuario en cada una.

---

## 🌍 `/` (Landing Page / Ruta Raíz)
La cara pública de la plataforma, diseñada para usuarios no autenticados y visitantes.
- **Funcionalidad:** Actúa como un Landing Page o sitio informativo sobre el Centro CAF Acámbaro. Ideal para SEO, captación de pacientes, y acceso rápido al portal de login.
- **Módulos:** Generalmente estático o impulsado por características dentro de `app/(landing)`.

---

## 📌 `/dashboard` (Inicio / Resumen)
Es la página de bienvenida y resumen de alto nivel tras iniciar sesión.
- **Funcionalidad:** Muestra métricas clave del día, actividades recientes y un panorama general del estado clínico y administrativo del Centro CAF Acámbaro.
- **Módulos:** Varios (Dashboard General).

---

## 📅 `/dashboard/agenda`
El corazón operativo de la clínica para gestionar todas las citas.
- **Funcionalidad:**
  - Despliega un **calendario interactivo (UI Grid/Weekly Grid)** con los espacios horarios (libres, sesiones pendientes, asistidas o canceladas).
  - **Programación:** Permite agregar pacientes directamente en espacios libres mediante un modal interactivo (`create-session-dialog`).
  - **Gestión de Estados:** Las sesiones en curso o "pendientes" se pueden marcar como *asistidas* o *canceladas*.
  - **Manejo de Conflictos y Validaciones:** Cuenta con validacion avanzada de solapamientos, advertencias de adeudos y bloqueos, comunicados siempre a través de **modales de advertencia y confirmación**.
- **Módulos que utiliza:** `agenda`, `sessions`, `clients`.

---

## 👥 `/dashboard/cliente`
La sección de gestión del padrón de pacientes/clientes.
- **Funcionalidad:**
  - **Listado (Data Table):** Muestra todos los pacientes con soporte para paginación, búsqueda (searchbar) y filtros.
  - **Creación y Edición:** Formularios para dar de alta nuevos pacientes o editar sus datos personales y clínicos básicos.
  - **Vista Detalle:** Al hacer clic en un cliente, se abre su expediente, mostrando:
    - Información de contacto y estado (activo/inactivo).
    - **Paquetes activos:** Control y venta de paquetes de terapias al cliente.
    - **Historial de Pagos y Sesiones:** Una vista de las transacciones y citas que ha tenido ese paciente en particular.
- **Módulos que utiliza:** `clients`, `packages`, `payments`, `sessions`.

---

## 📊 `/dashboard/analiticas`
La sección de BI (*Business Intelligence*) y reportes de la clínica.
- **Funcionalidad:**
  - Agrega información histórica sobre el desempeño financiero y operativo del centro.
  - Generación de gráficos y métricas (ej. ingresos mensuales, sesiones por especialista, terapias más solicitadas).
  - Incluye manejo avanzado de rangos de fechas y huso horario estricto para no desvirtuar las métricas de ingresos.
- **Módulos que utiliza:** Consultas agregadas (generalmente a través de reportes y cruces de la BD).

---

## ⚙️ `/dashboard/administracion`
El panel de control administrativo, restringido a roles con altos privilegios (ej. administradores).

### 🏷️ `/dashboard/administracion/paquetes`
- **Funcionalidad:** Gestión del catálogo de paquetes (Definición de paquetes base). Aquí se determina cuántas sesiones trae un "Paquete de Lenguaje", cuál es su costo y reglas.
- **Módulos que utiliza:** `package-definitions`.

### 🛡️ `/dashboard/administracion/usuarios`
- **Funcionalidad:** Gestión del personal (terapeutas, recepcionistas, administradores).
- Permite invitar, crear, suspender o editar los roles del personal que opera el dashboard.
- **Módulos que utiliza:** `users`, roles de autenticación (Better Auth).

---

## 👤 `/dashboard/perfil`
Ajustes propios del usuario actualmente logueado.
- **Funcionalidad:** 
  - Cambio de avatar, información personal.
  - Gestión de contraseña y sesiones web activas.
- **Módulos que utiliza:** `core/auth`, configuración de cuenta.

---

## 🔒 Rutas de Autenticación (`/(auth)`)
Las puertas de entrada al sistema, separadas del layout principal del dashboard.

### 🔑 `/login`
- **Funcionalidad:** Pantalla principal para que el personal autorizado ingrese sus credenciales. Implementa validaciones, mensajes de error (ej. credenciales inválidas) y redirige automáticamente al `/dashboard` en caso de éxito.
- **Módulos que usa:** `core/auth/auth-client.ts`, Server Actions de Better Auth.

### 📝 `/registro`
- **Funcionalidad:** Pantalla de registro para nuevos integrantes del personal (si la configuración de `better-auth` lo permite o está bajo invitación).

---

## 🛑 Limites de Error y Páginas 404
Componentes especiales que atrapan y manejan flujos inesperados, garantizando una buena UX (User Experience).

### 🔍 `not-found.tsx` (Páginas 404)
El proyecto cuenta con múltiples niveles de "Página no encontrada" ajustados al contexto:
- **Global (`/src/app/not-found.tsx`):** Un 404 genérico para rutas que no existen fuera de la zona autenticada. Sugiere volver a la página pública o de inicio.
- **Dashboard (`/src/app/(dashboard)/not-found.tsx`):** Un 404 **contextualizado** dentro del propio entorno del dashboard (manteniendo la barra lateral y diseño). Este salta cuando buscas recursos inexistentes (ej. id de cliente borrado) e incluye un botón inteligente de 'Regresar' para no perder tu historial.

### 🐛 `error.tsx` (Error Boundary Global)
Un componente **Boundary de React**, ubicado en `/src/app/error.tsx`, que intercepta *crashes* imprevistos o errores sin atrapar en Server Components o Client Components.
- **Funcionalidades Clave:**
  1. **Interceptador de Errores Genéricos:** Atrapa crashes (ej. base de datos caída o fallos de render) y muestra una pantalla amigable ("Algo salió mal") con la opción "Intentar de nuevo".
  2. **Detector de Errores de Autenticación / Sesión Expirada:** Tiene una lógica vital (*isAuthError*) que lee si el error fue provocado por intentar acceder a algo sin sesión. Si detecta esto, cambia toda la pantalla para decirle al usuario: `"Sesión Expirada: Por favor, inicia sesión nuevamente"` y provee un atajo rápido de vuelta al `/login`.
  3. **Visor de Desarrollo:** Si estás en modo de desarrollo (`NODE_ENV === "development"`), este boundary imprime la traza original del error y el "digest" en pantalla para ayudar a depurarlo, pero **oculta** esos detalles técnicos horribles en Producción.

---

> *Este documento es complementario a `Architecture.md` y sirve como guía rápida de navegación funcional para el desarrollo y QA.*
