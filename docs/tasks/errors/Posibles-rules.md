### 🚦 Guía de Decisión (Cuándo usar qué)

| Tipo de Error | Recomendación | Ejemplo |
| :--- | :--- | :--- |
| **Error de Servidor (Server Action)** | **SIEMPRE Centralizar** | `APP_ERROR_CODES.USER_ALREADY_EXISTS` |
| **Validación de Dominio** | **SIEMPRE Centralizar** | `APP_ERROR_CODES.MAX_SESSIONS_REACHED` |
| **Validación UI Local** | **String Hardcodeado** | `toast.error("Las contraseñas no coinciden")` |
| **Feedback UI (Éxito)** | **String Hardcodeado** | `toast.success("Perfil actualizado")` |

Para feedback puramente visual en componentes de cliente (Client Components), **es aceptable usar strings directos** si ese error no proviene del backend. No sobre-compliquemos la UI.

---

## 📋 Observaciones sobre Mensajes Hardcodeados

### ✅ Casos donde Strings Hardcodeados son Apropiados

1. **Mensajes de Éxito (UI Feedback)**
   ```typescript
   toast.success("Perfil actualizado correctamente");
   toast.success("Contraseña actualizada correctamente");
   ```
   **Por qué:** Son específicos de la UI, no vienen del servidor, fáciles de encontrar y editar.

2. **Validaciones Zod (Client-Side)**
   ```typescript
   const schema = z.object({
     password: z.string().min(8, "Mínimo 8 caracteres"),
     confirmPassword: z.string(),
   }).refine((data) => data.password === data.confirmPassword, {
     message: "Las contraseñas no coinciden", // ← Hardcodeado en schema
     path: ["confirmPassword"],
   });
   ```
   **Por qué:** El mensaje está junto a la regla de validación, fácil de leer y mantener.

### ⚠️ Casos donde Deberías Centralizar

1. **Errores de Better-Auth**
   ```typescript
   // ❌ Actual (hardcodeado)
   if (passwordResult.error) {
     toast.error("La contraseña actual es incorrecta");
   }
   
   // ✅ Recomendado (centralizado)
   import { getErrorMessage } from '@/core/errors/error-mapping';
   
   if (passwordResult.error) {
     const message = getErrorMessage(passwordResult.error.message);
     toast.error(message);
   }
   ```
   **Por qué:** Better-Auth devuelve códigos específicos, el hardcoded asume que cualquier error es "contraseña incorrecta".

2. **Catch Blocks Genéricos**
   ```typescript
   // ❌ Actual (pierde información)
   catch (error) {
     toast.error("Error al actualizar perfil");
   }
   
   // ✅ Recomendado (más informativo)
   catch (error: any) {
     const message = getErrorMessage(error.message || "UNKNOWN_ERROR");
     toast.error(message);
   }
   ```
   **Por qué:** Muestra el error real en lugar de un mensaje genérico.

---

## 🔧 TO-DO: Mejorar `mapActionError` para Errores de Prisma

### Problema Actual

Cuando Prisma lanza un error de constraint único (P2002), `mapActionError` retorna un mensaje genérico:

```typescript
// Error de Prisma
{
  code: 'P2002',
  meta: { target: ['email'] }  // ← Prisma SÍ dice qué campo
}

// mapActionError actual
return new Error("Ya existe un registro con estos datos."); // ← Genérico
```

**Usuario ve:** "Ya existe un registro con estos datos." (no sabe si es email, username, etc.)

### Propuesta: Extraer Campo del Meta de Prisma

```typescript
// src/core/errors/error-mapping.ts

if (prismaError.code === PRISMA_ERROR_CODES.UNIQUE_CONSTRAINT_VIOLATION) {
  const target = prismaError.meta?.target as string[] | undefined;
  
  if (target && target.length > 0) {
    const field = target[0];
    
    // Mensajes específicos por campo
    const fieldMessages: Record<string, string> = {
      email: "Este correo electrónico ya está registrado",
      username: "Este nombre de usuario ya está en uso",
      phone: "Este número de teléfono ya está registrado",
    };
    
    return new Error(fieldMessages[field] || `Ya existe un registro con este ${field}`);
  }
  
  return new Error("Ya existe un registro con estos datos.");
}
```

**Usuario vería:** "Este correo electrónico ya está registrado" ✅

### ✅ Pros de Implementarlo

1. **Mejor UX** - Usuario sabe exactamente qué campo está duplicado
2. **Centralizado** - No repites código en cada action
3. **Fácil de extender** - Solo agregas campos al mapeo
4. **Fallback robusto** - Si el campo no está mapeado, muestra "Ya existe un registro con este {campo}"

### ❌ Contras de Implementarlo

1. **Complejidad adicional** - Más lógica en `mapActionError`
2. **Mantenimiento** - Tienes que agregar cada nuevo campo al mapeo
3. **Limitado a campos comunes** - Campos específicos de dominio (ej: "packageId") no tienen mensajes amigables

### 🎯 Recomendación

**SÍ, implementarlo es buena idea.**

**Razones:**
- ✅ El beneficio de UX justifica la complejidad (es mínima)
- ✅ Solo necesitas mapear 5-10 campos comunes (email, username, phone, dni, rfc)
- ✅ El fallback `"Ya existe un registro con este {campo}"` cubre campos no mapeados
- ✅ Es una mejora que beneficia a TODAS las actions sin tocar su código

**Cuándo NO implementarlo:**
- ❌ Si solo tienes 1-2 campos únicos en todo el proyecto (no vale la pena)
- ❌ Si prefieres mensajes específicos de dominio en cada action (ej: "El cliente ya existe" vs "Email ya registrado")

### 📝 Implementación Sugerida

**Prioridad:** Media-Baja (nice to have, no urgente)

**Esfuerzo:** 10 minutos

**Pasos:**
1. Actualizar `PrismaErrorLike` interface para incluir `meta.target`
2. Agregar lógica de extracción de campo en el bloque P2002
3. Crear mapeo de campos comunes
4. Probar con un caso de email duplicado

**Alternativa (Si no implementas):**
Mantener el mensaje genérico actual. Funciona, solo es menos específico.

---

## 🎓 Resumen de Decisiones

| Aspecto | Decisión | Estado |
|:---|:---|:---:|
| **Mensajes de éxito** | Hardcodeados | ✅ Mantener |
| **Validaciones Zod** | Hardcodeados en schema | ✅ Mantener |
| **Errores Better-Auth** | Centralizar con `getErrorMessage` | ⏸️ TO-DO |
| **Catch blocks genéricos** | Centralizar con `getErrorMessage` | ⏸️ TO-DO |
| **Prisma P2002 (campo específico)** | Mejorar `mapActionError` | ⏸️ TO-DO (Opcional) |

**Prioridad de Implementación:**
1. Centralizar errores de Better-Auth (Alto impacto, bajo esfuerzo)
2. Mejorar catch blocks (Medio impacto, bajo esfuerzo)
3. Mejorar Prisma P2002 (Bajo impacto, bajo esfuerzo)
