# 🧠 Frontend Error Handling Strategy (Zod Integration)

**Date:** 2026-01-14
**Context:** Currently, Server Actions throw `APP_ERROR_CODES.VALIDATION_ERROR` (generic) when Zod parsing fails on the server. The frontend relies on form libraries (like React Hook Form) for client-side validation, so server-side Zod errors are often a "fallback".

## 🎯 Objective
Empower the frontend to display **specific field errors** returned by the server, instead of a generic "Invalid Data" toast.

---

## Conclusión final: Revisar ZOD_FIELD_ERRORS

## 🏗️ Proposed Architecture (Future Feature)

### 1. The `ActionResponse` Type
Instead of throwing errors or returning raw data/void, all actions should return a standard envelope.

```typescript
type ActionResponse<T> = 
  | { success: true; data: T }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };
```

### 2. Server Action Wrapper
Create a higher-order function to wrap all actions. This wrapper handles the `try/catch` and Zod parsing automatically.

```typescript
// src/core/actions/safe-action.ts
export async function safeAction<TInput, TOutput>(
  schema: z.Schema<TInput>,
  handler: (data: TInput) => Promise<TOutput>
): Promise<ActionResponse<TOutput>> {
  return async (rawData: unknown) => {
    // 1. Zod Parsing
    const result = schema.safeParse(rawData);
    if (!result.success) {
      return {
        success: false,
        error: APP_ERROR_CODES.VALIDATION_ERROR,
        fieldErrors: result.error.flatten().fieldErrors // 💡 The Magic
      };
    }

    // 2. Execution
    try {
      const data = await handler(result.data);
      return { success: true, data };
    } catch (error) {
       // 3. Error Mapping
       return { 
         success: false, 
         error: mapActionError(error).message 
       };
    }
  };
}
```

### 3. Frontend Consumption (React Hook Form)
The frontend helper would automatically map `fieldErrors` back to the form inputs.

```typescript
const onSubmit = async (data) => {
  const res = await createClientAction(data);
  
  if (!res.success) {
    if (res.fieldErrors) {
      // Sets errors on specific inputs (e.g., 'email' becomes red)
      Object.entries(res.fieldErrors).forEach(([field, messages]) => {
         form.setError(field, { message: messages[0] });
      });
    } else {
      toast.error(res.error); // Generic toast for non-field errors
    }
    return;
  }
  
  toast.success("Creado correctamente");
};
```

---

## ⚖️ Trade-offs

### ✅ Pros (Ventajas)
1.  **UX Superior**: The user sees exactly *which* field failed (e.g., "Email already in use" right under the input), even if the error came from the DB.
2.  **Type Safety**: The `ActionResponse` guarantees the frontend handles both success and failure cases.
3.  **Less Boilerplate**: No need to write `try/catch` or `schema.parse` in every single action file.

### ❌ Cons (Desventajas)
1.  **Refactor Cost**: Requires changing **all** actions signature and **all** frontend components consuming them.
2.  **Complexity**: Wrappers can hide logic, making debugging slightly harder for juniors.
3.  **Two Validation Layers**: You still need Client-Side validation (for speed), so you end up duplicating (or sharing) schemas.

## 📝 Recommendation
Implement this **gradually** for complex forms (like "Create Client" or "Register User") where server-side validation rules (uniqueness, exact format) match client-side fields. For simple actions (like "Delete"), the current `throw` strategy is sufficient.
