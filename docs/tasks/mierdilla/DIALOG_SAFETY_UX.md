# 🛡️ UX Analysis: Closing Dialogs during Pending Transitions

## 🚨 El Problema identificad

Has observado que **el diálogo puede cerrarse mientras el formulario se está enviando**, incluso usando `useTransition`.

### ¿Por qué ocurre esto?
`startTransition` (y `useTransition`) está diseñado para mantener la UI responsiva y no bloqueante. Esto significa que **React no impide la interacción del usuario** por defecto.
- El usuario puede hacer clic fuera del diálogo (overlay).
- El usuario puede presionar `Escape`.
- El usuario puede hacer clic en "Cancelar" (si no está deshabilitado).

Si esto sucede, se dispara `onOpenChange(false)`, cerrando el componente visualmente.

### ⚠️ ¿Qué provoca esto? (Riesgos UX)

Aunque el `Server Action` seguirá ejecutándose en segundo plano:

1.  **Pérdida de Contexto de Error:** Si la acción falla y el diálogo ya se cerró, el usuario verá un `toast.error` pero no tendrá el formulario abierto para corregir el dato inmediatamente. Tendrá que volver a abrirlo y volver a llenar todo (ya que el componente se desmontó y `useForm` se reinició).
2.  **Sensación de "Falso Éxito":** Al cerrarse el diálogo, el usuario asume que "ya terminó", pero si la acción tarda 2 segundos más, hay una desconexión cognitiva.
3.  **Estado Inconsistente (Race Conditions):** Si el usuario reabre el diálogo muy rápido mientras el anterior request sigue volando, podría haber solapamiento de notificaciones.

### ✅ Recomendación

Para transiciones críticas (Crear/Editar/Eliminar), se recomienda **bloquear el cierre** mientras `isPending` sea `true`.

#### 1. Bloquear `onOpenChange`
Evita que el diálogo se cierre desde cualquier trigger (Click outside, Escape, Cancelar programático).

```tsx
<Dialog 
  open={open} 
  onOpenChange={(newOpen) => {
    // Si queremos cerrar (newOpen === false) pero está cargando, lo impedimos.
    if (!newOpen && isPending) return;
    onOpenChange(newOpen);
  }}
>
```

#### 2. Deshabilitar Interacciones Manuales
Para mejor feedback visual, deshabilita el botón de cancelar explícitamente.

```tsx
<Button 
  variant="outline" 
  onClick={() => onOpenChange(false)} 
  disabled={isPending} // 👈 Añadir esto
>
  Cancelar
</Button>
```

#### 3. (Opcional) Bloquear interacción forzada en `DialogContent`
Shadcn/Radix permite props para evitar cerrar al hacer click fuera:

```tsx
<DialogContent 
  onInteractOutside={(e) => {
    if (isPending) e.preventDefault();
  }}
>
```

### 📝 Next Steps
Se ha añadido una tarea al Backlog para implementar este "Lock Pattern" en los diálogos críticos.
