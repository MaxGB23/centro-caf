import { Box, Users } from "lucide-react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";

export function AdministrationView() {
  return (
    <div className="gap-4 p-4 lg:p-6">
      <div>
        <div className="flex flex-col gap-2 px-2">
          <h1 className="text-3xl font-bold tracking-tight">Administración</h1>
          <p className="text-muted-foreground">
            Selecciona una sección para administrar el sistema
          </p>
        </div>

        <div className="mt-6">
          {/* Card 1: Administración de Usuarios */}
          <Link
            href="/dashboard/administracion/usuarios"
            prefetch={false}
            className="group"
          >
            <Card className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 cursor-pointer border-border mb-4">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center mb-4 bg-blue-100 dark:bg-blue-900/30 transition-colors">
                  <Users className="size-6 text-blue-600 dark:text-cyan-400" />
                </div>
                <CardTitle className="text-xl">
                  Administración de Usuarios
                </CardTitle>
                <CardDescription className="text-pretty">
                  Gestiona usuarios, permisos y roles del sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center text-sm text-muted-foreground mb-4">
                  <span className="w-2 h-2 rounded-full bg-green-500 mr-2" />
                  Disponible
                </div>
              </CardContent>
            </Card>
          </Link>

          {/* Card 2: Administración de Paquetes */}
          <Link
            href="/dashboard/administracion/paquetes"
            prefetch={false}
            className="group"
          >
            <Card className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 cursor-pointer border-border">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center mb-4 bg-green-100 dark:bg-green-900/30 transition-colors">
                  <Box className="size-6 text-green-500 dark:text-green-400" />
                </div>
                <CardTitle className="text-xl">
                  Administración de Paquetes
                </CardTitle>
                <CardDescription className="text-pretty">
                  Gestiona paquetes de sesiones disponibles
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center text-sm text-muted-foreground mb-4">
                  <span className="w-2 h-2 rounded-full bg-green-500 mr-2" />
                  Disponible
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
