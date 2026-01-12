// import { getPackageDefinitions } from "@/modules/package-definitions/queries";
// import { DataTable } from "@/modules/package-definitions/components/data-table";
// import { columns } from "@/modules/package-definitions/components/columns";
// import { PackageDefinitionDialog } from "@/modules/package-definitions/components/package-definition-dialog";

export default async function PackagesAdminPage() {
  // const packageDefinitions = await getPackageDefinitions();

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6 max-w-4xl">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between">
        <div className="flex flex-col gap-2 px-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Administración de Paquetes
          </h1>
          <p className="text-muted-foreground">
            Gestiona los tipos de paquetes y sus costos.
          </p>
          <h2 className="text-2xl font-bold tracking-tight">
            ** 🟡 En desarrollo **
          </h2>
        </div>
        <div className="flex md:items-end">
          {/* <PackageDefinitionDialog /> */}
        </div>
      </div>

      {/* <DataTable columns={columns} data={packageDefinitions} /> */}
    </div>
  );
}