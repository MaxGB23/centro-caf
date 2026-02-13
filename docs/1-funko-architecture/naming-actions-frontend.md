# 🏗️ Guía de Naming: Acciones y Frontend

## 🟢 Mejora 1 — Alias de `result.data` (La más recomendable)

### 🔴 Ahora
```typescript
const { sessionId, status } = result.data;
```

**Problema:** Mentalmente `data` es muy genérico y puede confundirse con datos de la base de datos.

### ✅ Mejor
```typescript
const { data: validatedInput } = result;
const { sessionId, status } = validatedInput;
```

#### ✔️ Beneficios
- Deja claro que el input ya ha sido validado.
- Evita confusión con “data de DB”.
- Es un patrón senior común.
- Escala mejor cuando hay más variables en el ámbito.

### 🧠 Alternativa compacta
Si quieres menos líneas:
```typescript
const {
  data: { sessionId, status },
} = result;
```
*Nota: La versión con `validatedInput` suele ser más legible en archivos de código extenso.*

---

## 🟢 Mejora 2 — `result` → `parsed` (Recomendado)

### 🔴 Ahora
```typescript
const result = updateSessionStatusSchema.safeParse(input);
```

**Problema:** `result` es un nombre genérico.

### ✅ Mejor
```typescript
const parsed = updateSessionStatusSchema.safeParse(input);

if (!parsed.success) {
  // ...
}

const { data: validatedInput } = parsed;
```

#### ✔️ Por qué
- Comunica la intención (ya fue parseado/auditado).
- Es una convención ampliamente utilizada.
- Reduce la ambigüedad.

---

## 🟡 Mejora 3 — `dataToUpdate` → `updateData`

*Esta mejora es pequeña pero aporta higiene al código.*

### 🔴 Ahora
```typescript
const dataToUpdate: Prisma.SessionRecordUpdateInput = {
  status,
};
```

### ✅ Mejor
```typescript
const updateData: Prisma.SessionRecordUpdateInput = {
  status,
};
```

#### ✔️ Por qué
- Más corto y directo.
- Más natural dentro del ecosistema de Prisma.
- Estándar común en codebases grandes.

---

## 🟡 Mejora 4 — Frontend `data` → `formValues`

### 🔴 Ahora
```typescript
function onSubmit(data: UpdateSessionFormValues)
```

### ✅ Mejor
```typescript
function onSubmit(formValues: UpdateSessionFormValues)

// Uso:
const { sessionDate, sessionTime, status } = formValues;
```

#### ✔️ Beneficios
- Auto-documenta el origen de los datos.
- Evita confusión con `response.data`.
- Muy útil a medida que el componente de UI crece.

---

## 🟡 Mejora 5 — Nombre de variable `session` (Opcional)

### 🔴 Ahora
```typescript
const session = await prisma.sessionRecord.findUnique(...)
```

### ✅ Mejor
```typescript
const existingSession = await prisma.sessionRecord.findUnique(...)
```

#### ✔️ Cuándo vale la pena
- Cuando hay múltiples variables relacionadas con sesiones en el mismo scope.
- Cuando la función de la acción crece significativamente.
- Cuando existen mutaciones complejas.

---

## 🏆 Ejemplo Final: Action con mejoras aplicadas

Esta es la versión recomendada que combina higiene y legibilidad sin sobre-ingeniería:

```typescript
export async function updateSessionStatus(
  input: UpdateSessionStatusInput
): Promise<ActionResult<SessionRecord>> {
  const parsed = updateSessionStatusSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { data: validatedInput } = parsed;
    const { sessionId, status } = validatedInput;

    const session = await prisma.sessionRecord.findUnique({
      where: { id: sessionId },
      include: { clientPackage: true },
    });

    if (!session) {
      return {
        success: false,
        code: APP_ERROR_CODES.SESSION_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.SESSION_NOT_FOUND),
      };
    }

    const realClientId = session.clientPackage.clientId;

    if (!session.sessionDate) {
      return {
        success: false,
        code: APP_ERROR_CODES.SESSION_DATE_REQUIRED,
        error: getErrorMessage(APP_ERROR_CODES.SESSION_DATE_REQUIRED),
      };
    }

    const updateData: Prisma.SessionRecordUpdateInput = {
      status,
    };

    const updatedSession = await prisma.sessionRecord.update({
      where: { id: sessionId },
      data: updateData,
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`);

    return { success: true, data: updatedSession };
  } catch (error) {
    return handleActionError(error);
  }
}
```
 manual de recomendaciones aplicadas.