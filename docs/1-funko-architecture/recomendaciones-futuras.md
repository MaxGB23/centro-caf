# 🧠 Resumen de mejoras de naming

## 1️⃣ `data` (response) → `payload`

- **Impacto**: 🟡 medio
- **Prioridad**: opcional / pro

### Qué es
Cambiar en `ActionResult`:
```typescript
{ success: true; data: T }
```
por:
```typescript
{ success: true; payload: T }
```

### Por qué
- `data` es demasiado genérico.
- `payload` describe mejor “lo que devuelve la acción”.
- Reduce ambigüedad en proyectos grandes.

### Cuándo aplicarlo
- ✅ codebases medianos/grandes.
- ❌ proyectos pequeños (como el tuyo actual — buena decisión no tocarlo).

---

## 2️⃣ `error` (string) → `message`

- **Impacto**: 🔥 alto
- **Prioridad**: recomendada

### Qué es
```typescript
{ error: string }
```
→
```typescript
{ message: string }
```

### Por qué
- `error` sugiere objeto `Error`, pero tú guardas un `string`.
- `message` es el estándar en APIs.
- Mejora la semántica.

### Cuándo aplicarlo
- ✅ prácticamente siempre en proyectos nuevos.
- ⚠️ cambiarlo en proyectos vivos puede ser costoso.

---

## 3️⃣ Extraer tipo `WarningResult`

- **Impacto**: 🟡 medio
- **Prioridad**: pro / escalabilidad

### Qué es
Pasar de:
```typescript
warning: {
  code: string;
  message: string;
  data?: any;
}
```
a:
```typescript
type WarningResult = {
  code: string;
  message: string;
  data?: unknown;
};
```

### Por qué
- Más legible.
- Reutilizable.
- Mejor tipado.
- Más mantenible.

### Cuándo aplicarlo
- ✅ cuando el proyecto crece.
- ❌ innecesario en proyectos pequeños.

---

## 4️⃣ `data` (form handler) → `formValues`

- **Impacto**: 🟢 bajo
- **Prioridad**: nice-to-have

### Qué es
```typescript
function onSubmit(data: FormValues)
```
→
```typescript
function onSubmit(formValues: FormValues)
```

### Por qué
- Auto-documenta el origen.
- Reduce ambigüedad mental.
- Útil en componentes grandes.

### Cuándo aplicarlo
- ✅ formularios complejos.
- ❌ opcional en proyectos pequeños.