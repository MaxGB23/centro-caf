# 📚 Ejemplos de Código - Sistema de Paquetes

## Uso de Utilidades de Paquetes

### Obtener nombre de display

```typescript
import { getPackageDisplayName } from "@/shared/utils/package-helpers";

// Paquete legacy
const legacyName = getPackageDisplayName("S1"); // "1 sesión"

// Paquete dinámico
const dynamicName = getPackageDisplayName("paq_abc123"); // "paq_abc123"
```

### Con definición completa

```typescript
import { getPackageDisplayNameWithDef } from "@/shared/utils/package-helpers";

const packageDef = { name: "Paquete Premium" };
const name = getPackageDisplayNameWithDef("paq_123", packageDef); // "Paquete Premium"
```

### Verificar si es legacy

```typescript
import { isLegacyPackage } from "@/shared/utils/package-helpers";

if (isLegacyPackage("S1")) {
  console.log("Es un paquete legacy");
}
```

---

## Server Actions

### Crear Paquete

```typescript
import { createPackage } from "@/modules/packages/actions/create-package";

try {
  const newPackage = await createPackage({
    clientId: "client-uuid",
    packageType: "paq_abc123", // Puede ser legacy o dinámico
    totalPrice: 1000,
    startDate: new Date("2026-01-10"),
  });
  
  console.log("Paquete creado:", newPackage);
} catch (error) {
  console.error("Error:", error.message);
  // Posibles errores:
  // - "Datos inválidos" (validación Zod)
  // - "El paquete seleccionado no existe o no es válido"
  // - "Error al crear el paquete" (error de DB)
}
```

### Actualizar Paquete

```typescript
import { updatePackage } from "@/modules/packages/actions/update-package";

try {
  const updated = await updatePackage({
    packageId: "package-uuid",
    clientId: "client-uuid",
    packageType: "S5", // Cambiar a legacy
    totalPrice: 1250,
    status: "Activo",
  });
  
  console.log("Paquete actualizado:", updated);
} catch (error) {
  console.error("Error:", error.message);
}
```

---

## Componentes de UI

### Cargar Paquetes Disponibles

```typescript
import { getActivePackageDefinitions } from "@/modules/package-definitions/queries";

useEffect(() => {
  if (open) {
    getActivePackageDefinitions()
      .then((packages) => {
        setAvailablePackages(packages);
        // packages = [{ id: "paq_1", name: "Paquete 1", price: 1000 }, ...]
      })
      .catch((err) => {
        console.error("Failed to load packages", err);
        toast.error("Error cargando los tipos de paquetes");
      });
  }
}, [open]);
```

### Renderizar Select de Paquetes

```tsx
<Select onValueChange={field.onChange} value={field.value}>
  <SelectTrigger id="package-type">
    <SelectValue placeholder="Selecciona un paquete" />
  </SelectTrigger>
  <SelectContent>
    {availablePackages.map((pkg) => (
      <SelectItem key={pkg.id} value={pkg.id}>
        {pkg.name} - ${pkg.price}
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

### Auto-completar Precio

```typescript
const watchedPackageType = packageForm.watch("packageType");

useEffect(() => {
  const selectedPkg = availablePackages.find(p => p.id === watchedPackageType);
  if (selectedPkg) {
    packageForm.setValue("totalPrice", selectedPkg.price);
  }
}, [watchedPackageType, availablePackages, packageForm]);
```

---

## Validación

### Schema Zod para Crear Paquete

```typescript
const createPackageSchema = z.object({
  clientId: z.string().uuid(),
  packageType: z.string().min(1, "Selecciona un tipo de paquete"),
  totalPrice: z.coerce.number().min(0, "El precio es requerido"),
  startDate: z.string().refine((date) => !isNaN(Date.parse(date)), {
    message: "Fecha inválida",
  }),
});
```

### Validación de Existencia en Servidor

```typescript
// En la Server Action
const legacyPackages = ["S1", "S5", "S10", "S20"];

if (!legacyPackages.includes(packageType)) {
  const packageExists = await prisma.packageDefinition.findUnique({
    where: { id: packageType },
  });

  if (!packageExists) {
    throw new Error("El paquete seleccionado no existe o no es válido");
  }
}
```

---

## Queries de Base de Datos

### Obtener Paquetes Activos

```typescript
const activePackages = await prisma.packageDefinition.findMany({
  where: { isActive: true },
  orderBy: { price: "asc" },
});
```

### Crear Paquete para Cliente

```typescript
const newPackage = await prisma.clientPackage.create({
  data: {
    clientId: "client-uuid",
    packageType: "paq_abc123",
    totalPrice: 1000,
    startDate: new Date(),
    status: "Activo",
  },
});
```

### Marcar Paquetes Anteriores como Terminados

```typescript
await prisma.clientPackage.updateMany({
  where: {
    clientId: clientId,
    status: "Activo",
    id: { not: newPackageId }, // Excluir el nuevo
  },
  data: {
    status: "Terminado",
  },
});
```

---

## Error Handling

### En Cliente (Dialog)

```typescript
async function onSubmitPackage(data: PackageFormValues) {
  setIsCreatingPackage(true);

  try {
    await createPackage(formattedData);
    toast.success("Paquete creado correctamente");
    packageForm.reset();
    onOpenChange(false);
  } catch (error: any) {
    // El error viene de la Server Action
    toast.error(error.message || "Error al crear el paquete");
  } finally {
    setIsCreatingPackage(false);
  }
}
```

### En Servidor (Action)

```typescript
try {
  // Lógica de negocio
  const newPackage = await prisma.clientPackage.create({ ... });
  return newPackage;
} catch (error: any) {
  console.error("Error creating package:", error);
  
  // Preservar errores específicos
  if (error.message === "El paquete seleccionado no existe o no es válido") {
    throw error;
  }
  
  // Error genérico para otros casos
  throw new Error("Error al crear el paquete");
}
```

---

## Migración de Datos (Futuro)

### Crear PackageDefinitions para Legacy

```sql
INSERT INTO package_definitions (id, name, price, "isActive", "createdAt", "updatedAt")
VALUES 
  ('S1', '1 sesión', 350, true, NOW(), NOW()),
  ('S5', '5 sesiones', 1250, true, NOW(), NOW()),
  ('S10', '10 sesiones', 2500, true, NOW(), NOW()),
  ('S20', '20 sesiones', 5200, true, NOW(), NOW());
```

### Actualizar Código Post-Migración

```typescript
// ANTES (con whitelist)
const legacyPackages = ["S1", "S5", "S10", "S20"];
if (!legacyPackages.includes(packageType)) {
  // Validar en DB
}

// DESPUÉS (todo desde DB)
const packageExists = await prisma.packageDefinition.findUnique({
  where: { id: packageType },
});

if (!packageExists) {
  throw new Error("El paquete seleccionado no existe o no es válido");
}
```

---

## Testing

### Test de Integración (Ejemplo)

```typescript
describe("Package Assignment", () => {
  it("should create package with dynamic type", async () => {
    // Arrange
    const packageDef = await prisma.packageDefinition.create({
      data: { id: "TEST_PKG", name: "Test", price: 1000, isActive: true },
    });
    
    // Act
    const result = await createPackage({
      clientId: "client-uuid",
      packageType: "TEST_PKG",
      totalPrice: 1000,
      startDate: new Date(),
    });
    
    // Assert
    expect(result.packageType).toBe("TEST_PKG");
    expect(result.totalPrice).toBe(1000);
  });
  
  it("should reject non-existent package", async () => {
    // Act & Assert
    await expect(
      createPackage({
        clientId: "client-uuid",
        packageType: "FAKE_PKG",
        totalPrice: 1000,
        startDate: new Date(),
      })
    ).rejects.toThrow("El paquete seleccionado no existe o no es válido");
  });
});
```

---

## Patrones Comunes

### Patrón: Fallback para Display

```typescript
// En cualquier componente que muestre nombres de paquetes
{packageNames[pkg.type] || pkg.type}
```

### Patrón: Validación Condicional

```typescript
// Legacy: No validar en DB
// Dinámico: Validar en DB
const isLegacy = ["S1", "S5", "S10", "S20"].includes(packageType);
if (!isLegacy) {
  // Validar existencia
}
```

### Patrón: Auto-completar Precio

```typescript
// Observar cambios en tipo de paquete
const watchedType = form.watch("packageType");

// Actualizar precio cuando cambia el tipo
useEffect(() => {
  const pkg = packages.find(p => p.id === watchedType);
  if (pkg) {
    form.setValue("totalPrice", pkg.price);
  }
}, [watchedType, packages]);
```

---

## 🔗 Referencias

- **Diagnóstico Completo:** `PACKAGE_REFACTOR_DIAGNOSTICS.md`
- **Resumen Ejecutivo:** `PACKAGE_REFACTOR_SUMMARY.md`
- **Checklist de Testing:** `PACKAGE_REFACTOR_CHECKLIST.md`
- **Utilidades:** `src/shared/utils/package-helpers.ts`
- **Server Actions:** `src/modules/packages/actions/`
- **Componentes UI:** `src/modules/packages/components/`
