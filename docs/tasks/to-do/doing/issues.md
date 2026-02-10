# Hydration Warnings en Dashboard Layout

## 📝 Descripción del problema

En modo desarrollo, la aplicación muestra warnings de hidratación de React al recargar la página o durante el uso de Fast Refresh mientras se realizan cambios en el código.

El warning indica que el árbol HTML renderizado en el servidor no coincide con el árbol generado en el cliente durante la hidratación, y React advierte que dichas diferencias no serán corregidas automáticamente.

### Ejemplo de error:
El error se manifiesta con múltiples diffs en atributos como:
```diff
- aria-labelledby="radix-_R_qatpetabmqlb_-trigger-focus-documents"
+ aria-labelledby="radix-_R_6inebnabmqlb_-trigger-focus-documents"

- id="radix-_R_qatpetabmqlb_-content-focus-documents"
+ id="radix-_R_6inebnabmqlb_-content-focus-documents"
```

Estas diferencias se repiten en numerosos nodos del DOM, principalmente en atributos de accesibilidad (`id`, `aria-controls`, `aria-labelledby`, `aria-describedby`) generados automáticamente por Radix UI.

El stack trace apunta consistentemente al layout del dashboard:
`src/app/(dashboard)/layout.tsx (23:7) @ DashboardLayout`
`> <AppSidebar user={user} variant="inset" />`

---

## 🔍 Contexto en el que ocurre

- **Entorno:** Ocurre solo en modo desarrollo.
- **Frecuencia:** Se presenta de forma intermitente.
- **Disparadores:**
  - Al refrescar la página.
  - Al usar `pnpm dev` con Fast Refresh activo.
- **Persistencia:** El error suele desaparecer al hacer un refresh completo (F5).
- **Producción:** No se reproduce en el build de producción.

---

## 💡 Cómo se identificó la causa

El análisis del diff mostrado por React permitió identificar que:
1. Las diferencias no afectan contenido ni estructura visual, sino **IDs generados dinámicamente**.
2. Todos los IDs con diferencias siguen el patrón `radix-_R_...`.
3. Los componentes involucrados corresponden a **Radix UI primitives** (DropdownMenu, Tabs, Select, Dialog, etc.).
4. El problema se origina en un layout SSR async que renderiza componentes cliente complejos (sidebar, header, tablas interactivas).

Esto permitió concluir que el warning se debe a una desincronización entre el render del servidor y el cliente, provocada por la **regeneración no determinista de IDs de Radix** durante re-renders parciales del cliente en modo desarrollo.

---

## 🏁 Conclusión y Recomendación

### Razón técnica (Por qué NO desactivar SSR)
Si desactivamos el SSR del Sidebar (`ssr: false`):
- **Layout Shift (Salto visual):** El usuario entraría al dashboard y vería el contenido principal expandido. Una fracción de segundo después, el sidebar aparecería de golpe, empujando todo el contenido ("jankiness").
- **Parpadeo:** Se pierde la renderización inicial limpia que Next.js ofrece por defecto.

### Decisión final
**No se aplicará el cambio de `ssr: false`.** Se considera que es "matar moscas a cañonazos" y degradar la experiencia de usuario final por un inconveniente estético que solo ocurre en desarrollo.

**Estado:** Cerrado como comportamiento esperado en desarrollo debido a la naturaleza de los IDs de Radix UI y Fast Refresh.