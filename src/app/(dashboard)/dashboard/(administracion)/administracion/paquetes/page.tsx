import { requireAdmin } from "@/core/auth/guards";
import { PackagesDefTable } from "@/modules/package-definitions/components/tables/packages-def-table";
import type { PackageDef } from "@/modules/package-definitions/schemas";

export default async function PackageDefinitionsPage() {
  await requireAdmin();

  // Mock data as per plan
  const mockPackages: PackageDef[] = [
    {
      id: "S1",
      name: "1 sesión",
      sessions: 1,
      price: 350,
      status: "Activo",
    },
    {
      id: "S1_DOMICILIO",
      name: "1 sesión a domicilio",
      sessions: 1,
      price: 600,
      status: "Inactivo",
    },
    {
      id: "S5_PROMO_NAVIDAD",
      name: "5 sesiones promoción navidad",
      sessions: 5,
      price: 1000,
      status: "Inactivo",
    },
    {
      id: "S5",
      name: "5 sesiones",
      sessions: 5,
      price: 1400,
      status: "Activo",
    },
    {
      id: "S10",
      name: "10 sesiones",
      sessions: 10,
      price: 2800,
      status: "Activo",
    },
    {
      id: "S15",
      name: "15 sesiones",
      sessions: 15,
      price: 4200,
      status: "Activo",
    },
    {
      id: "S20",
      name: "20 sesiones",
      sessions: 20,
      price: 5600,
      status: "Activo",
    }
  ];

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6">
      <div className="flex flex-col gap-2 px-6">
        <h1 className="text-3xl font-bold tracking-tight">
          Listado de Paquetes Actuales
        </h1>
        <p className="text-muted-foreground">
          Define los tipos de paquetes disponibles
        </p>
      </div>

      <div className="px-6">
        <PackagesDefTable data={mockPackages} />
      </div>
    </div>
  );
}
