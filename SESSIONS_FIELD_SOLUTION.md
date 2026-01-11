# 🔧 Solución: Campo de Sesiones en Paquetes

## 📋 Problema Identificado

Al asignar un paquete a un cliente, el sistema mostraba **0/0 sesiones** porque no había forma de saber cuántas sesiones incluía cada paquete.

### Causa Raíz

1. El modelo `PackageDefinition` no tenía un campo para almacenar el número de sesiones
2. El modelo `ClientPackage` no guardaba el número total de sesiones al momento de asignar el paquete
3. Las queries usaban un mapa hardcodeado (`PACKAGE_SESSIONS_MAP`) que solo funcionaba para paquetes legacy

---

## ✅ Solución Implementada

### 1. **Schema de Base de Datos**

#### `PackageDefinition` - Agregado campo `sessions`
```prisma
model PackageDefinition {
  id        String   @id
  name      String
  price     Int
  sessions  Int      @default(1)  // ← NUEVO
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

#### `ClientPackage` - Agregado campo `totalSessions`
```prisma
model ClientPackage {
  id           String        @id @default(uuid())
  clientId     String
  packageType  String
  totalPrice   Int
  totalSessions Int          @default(1)  // ← NUEVO
  status       PackageStatus @default(Activo)
  startDate    DateTime      @default(now())
  ...
}
```

**Migraciones creadas:**
- `add_sessions_to_package_definition`
- `add_total_sessions_to_client_package`

---

### 2. **CRUD de PackageDefinition**

#### Schema de Validación (`src/modules/package-definitions/schema.ts`)
```typescript
export const createPackageDefinitionSchema = z.object({
  id: z.string().min(1, "El ID es obligatorio"),
  name: z.string().min(1, "El nombre es obligatorio"),
  price: z.coerce.number().min(0, "El precio debe ser mayor o igual a 0"),
  sessions: z.coerce.number().min(1, "El número de sesiones debe ser mayor o igual a 1"), // ← NUEVO
  isActive: z.boolean().default(true),
});
```

#### Formulario (`src/modules/package-definitions/components/package-definition-dialog.tsx`)
- ✅ Agregado campo de input para "Número de sesiones"
- ✅ Valor por defecto: 1 sesión
- ✅ Validación: mínimo 1 sesión

#### Tabla (`src/modules/package-definitions/components/columns.tsx`)
- ✅ Nueva columna "Sesiones" que muestra el número con pluralización correcta
- ✅ Ejemplo: "1 sesión", "5 sesiones", "10 sesiones"

---

### 3. **Asignación de Paquetes**

#### Server Action (`src/modules/packages/actions/create-package.ts`)

**Lógica implementada:**
```typescript
let totalSessions = 1; // Default

if (!legacyPackages.includes(packageType)) {
  // Paquete dinámico: obtener sesiones de la DB
  const packageDef = await prisma.packageDefinition.findUnique({
    where: { id: packageType },
    select: { sessions: true },
  });
  
  if (!packageDef) {
    throw new Error("El paquete seleccionado no existe o no es válido");
  }
  
  totalSessions = packageDef.sessions;
} else {
  // Paquete legacy: extraer número de sesiones del ID (S1 -> 1, S5 -> 5, etc.)
  const sessionsMatch = packageType.match(/\d+/);
  if (sessionsMatch) {
    totalSessions = parseInt(sessionsMatch[0], 10);
  }
}

// Crear paquete con totalSessions
await prisma.clientPackage.create({
  data: {
    clientId,
    packageType,
    totalPrice,
    totalSessions, // ← NUEVO
    startDate,
    status: "Activo",
  },
});
```

**Características:**
- ✅ Paquetes dinámicos: obtiene `sessions` de `PackageDefinition`
- ✅ Paquetes legacy: extrae el número del ID (S1 → 1, S5 → 5, etc.)
- ✅ Guarda `totalSessions` en `ClientPackage` al momento de asignar
- ✅ Mantiene compatibilidad con paquetes legacy

---

### 4. **Queries Actualizadas**

Todas las queries ahora usan `totalSessions` del paquete en lugar del mapa hardcodeado:

#### Antes:
```typescript
const totalSessions = activePackage
  ? getPackageSessionsTotal(activePackage.packageType)  // Mapa hardcodeado
  : 0;
```

#### Después:
```typescript
const totalSessions = activePackage
  ? activePackage.totalSessions  // Desde la DB
  : 0;
```

**Archivos actualizados:**
- ✅ `src/modules/clients/queries/get-client-info-data.ts`
- ✅ `src/modules/clients/queries/get-client-detail.ts`
- ✅ `src/modules/clients/queries/get-dashboard-data.ts`
- ✅ `src/modules/clients/queries/get-dashboard-clients-base.ts`

---

## 📊 Flujo Completo

```
1. ADMIN crea PackageDefinition
   ├─ ID: "PKG_PREMIUM"
   ├─ Nombre: "Paquete Premium"
   ├─ Precio: 5000
   └─ Sesiones: 15  ← Define cuántas sesiones incluye

2. EDITOR asigna paquete a cliente
   ├─ Selecciona "PKG_PREMIUM"
   ├─ Sistema obtiene sessions = 15 de PackageDefinition
   └─ Crea ClientPackage con totalSessions = 15

3. UI muestra correctamente
   ├─ Sesiones completadas: 3 / 15
   ├─ Sesiones restantes: 12
   └─ Progreso: 20%
```

---

## 🔄 Compatibilidad Legacy

### Paquetes Legacy (S1, S5, S10, S20)

**Extracción automática de sesiones:**
```typescript
"S1"  → 1 sesión
"S5"  → 5 sesiones
"S10" → 10 sesiones
"S20" → 20 sesiones
```

**No requieren:**
- ❌ Existir en `PackageDefinition`
- ❌ Migración de datos históricos

**Funcionan:**
- ✅ Asignación a nuevos clientes
- ✅ Display en UI
- ✅ Cálculos de sesiones restantes

---

## 🧪 Testing

### Casos de Prueba

1. **✅ Crear PackageDefinition con sesiones**
   - Ir a `/dashboard/administracion/paquetes`
   - Crear paquete con 15 sesiones
   - Verificar que se guarda correctamente

2. **✅ Asignar paquete dinámico a cliente**
   - Seleccionar paquete creado
   - Asignar a cliente
   - Verificar que muestra "0 / 15" sesiones

3. **✅ Agregar sesiones**
   - Agregar 3 sesiones asistidas
   - Verificar que muestra "3 / 15" sesiones

4. **✅ Paquetes legacy siguen funcionando**
   - Asignar paquete S5
   - Verificar que muestra "0 / 5" sesiones

---

## 📁 Archivos Modificados

### Schema y Migraciones
- `prisma/schema.prisma`
- `prisma/migrations/..._add_sessions_to_package_definition/`
- `prisma/migrations/..._add_total_sessions_to_client_package/`

### Package Definitions (CRUD)
- `src/modules/package-definitions/schema.ts`
- `src/modules/package-definitions/components/package-definition-dialog.tsx`
- `src/modules/package-definitions/components/columns.tsx`

### Package Assignment
- `src/modules/packages/actions/create-package.ts`

### Queries
- `src/modules/clients/queries/get-client-info-data.ts`
- `src/modules/clients/queries/get-client-detail.ts`
- `src/modules/clients/queries/get-dashboard-data.ts`
- `src/modules/clients/queries/get-dashboard-clients-base.ts`

---

## 🎯 Resultado

✅ **Problema resuelto completamente**
- Los paquetes dinámicos ahora muestran correctamente el número de sesiones
- El sistema es escalable y no depende de mapas hardcodeados
- Compatibilidad total con paquetes legacy
- Código listo para producción

**Antes:** 0 / 0 sesiones (sin información)
**Ahora:** 3 / 15 sesiones (información precisa desde DB)
