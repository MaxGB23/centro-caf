







8️⃣ Por qué el estado isPending no cancela el cierre del modal (Dialog) al dar click fuera del modal

useTransition:

Vive en el componente del form

No tiene relación con Radix

No bloquea eventos de pointer

Radix no sabe que hay una mutation en curso.

9️⃣ Cómo controlar este comportamiento (parte clave)

Radix te da hooks explícitos para esto.

🔒 Opción correcta: interceptar onInteractOutside
<DialogPrimitive.Content
  onInteractOutside={(event) => {
    if (isPending) {
      event.preventDefault();
    }
  }}
>


Esto:

Cancela el cierre

Solo mientras isPending

🔥 Esta es LA forma correcta con Radix.

Alternativa: controlar open manualmente
const [open, setOpen] = useState(false);

<Dialog open={open} onOpenChange={setOpen} />


Y luego:

onOpenChange={(nextOpen) => {
  if (isPending) return;
  setOpen(nextOpen);
}}