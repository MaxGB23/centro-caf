Mejores prácticas(de peor → mejor)
🟡 Opción 1 — Convertir “a mano” (lo que hacés ahora)
amount: Number(amount)


✔️ Funciona
❌ Frágil
❌ Repetitivo
❌ Fácil de olvidar

Aceptable para prototipos, no ideal para codebase grande.

🟢 Opción 2 — valueAsNumber(HTML / RHF)
  < input
type = "number"
{...register("amount", { valueAsNumber: true }) }
/>


Ahora:

data.amount // number


✔️ El form ya trabaja con números
✔️ Menos conversión manual
✔️ RHF hace el cast

⚠️ Ojo:

si el input está vacío → NaN

Zod debe manejar eso

En el schema:

z.number().positive()


Zod va a rechazar NaN, lo cual está bien.

🟢🧠 Opción 3 — z.preprocess(la mejor práctica)

Esta es la opción pro 🏆

const createPaymentFormSchema = z.object({
  amount: z.preprocess(
    (val) => Number(val),
    z.number().positive()
  ),
});


Qué hace esto:

Recibe "123"(string)

Lo transforma a 123

Luego valida que sea número positivo

Ahora:

el form puede enviar string

el backend puede recibir string

Zod se encarga de normalizar

🔥 Zod se vuelve el punto central de verdad.

Por qué z.preprocess es la mejor práctica

✔️ Un solo lugar para convertir

✔️ Frontend y backend usan el mismo schema

✔️ El tipo inferido ya es number

✔️ Menos bugs sutiles

✔️ Más fácil de mantener

Ejemplo:

type CreatePaymentFormValues =
  z.infer<typeof createPaymentFormSchema>;


amount ahora es number en todos lados.

Patrón recomendado(ideal)
Frontend

inputs envían strings

RHF no transforma

Zod normaliza

Backend

recibe datos crudos

Zod valida y transforma

DB recibe datos confiables

Usuario → Input → Zod → App → DB


No:

Usuario → Input → App → Zod → DB

Regla de oro 🧠

Nunca confíes en los tipos del input
Siempre confiá en el schema

El schema no solo valida, define la forma real de tus datos.

Qué te recomiendo hacer ahora mismo

Mover la conversión de amount a Zod(preprocess)

Usar z.infer como tipo único

Eliminar Number(amount) del frontend

Dejar que Zod sea el árbitro