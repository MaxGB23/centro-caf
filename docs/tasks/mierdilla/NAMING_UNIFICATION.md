# 🔧 Unificación de Naming (Inglés)

## Problema Detectado
Inconsistencias de naming entre español e inglés en schemas y componentes.

## ✅ Completado
1. **Payments:** `method` se mantiene en schemas (evita conflicto con palabra reservada `type` de TypeScript)
2. **Clients Actions:** `update-client.ts` migrado a `pathology` (inglés)
3. **Validación:** Todos los actions usan `safeParse` + `result.data`

## ⚠️ Pendiente - Requiere Cambios Manuales

### `client-info.tsx`
Cambiar todas las referencias de `patologia` → `pathology`:

**Schema (línea ~50):**
```typescript
// Antes
patologia: z.string().min(1, "La patología es requerida"),

// Después
pathology: z.string().min(1, "La patología es requerida"),
```

**Props interface (línea ~41):**
```typescript
// Antes
patologia: string

// Después
pathology: string
```

**Form defaults y reset (líneas ~68, ~80, ~96):**
```typescript
// Antes
patologia: client.patologia,

// Después
pathology: client.pathology,
```

**Controller name (línea ~198):**
```typescript
// Antes
name="patologia"

// Después
name="pathology"
```

**Display (línea ~280):**
```typescript
// Antes
{client.patologia}

// Después
{client.pathology}
```

### `client-detail-view.tsx`
Similar al anterior, cambiar `patologia` → `pathology` en:
- Props interface (línea ~30)
- Display (línea ~108)

## Validación
Después de los cambios, verificar que:
1. El formulario de edición de cliente funcione
2. La vista de detalle muestre la patología correctamente
3. No haya errores de TypeScript
