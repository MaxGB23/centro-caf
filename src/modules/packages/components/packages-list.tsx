"use client";

import { IconAlertHexagonFilled, IconCircleCheckFilled, IconClockHour4Filled, IconXboxXFilled } from "@tabler/icons-react";
import {
  Calendar,
  CalendarCheck,
  CircleCheckBig,
  DollarSign,
  Edit,
  MoreHorizontal,
  OctagonX,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/core/utils";
import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/core/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/core/ui/table";
import { DeletePackageDialog } from "@/modules/packages/components/delete-package-dialog";
import { EditPackageDialog } from "@/modules/packages/components/edit-package-dialog";
import { type PackageStatus, type PackageType } from "@/modules/packages/schemas";
import { CreatePaymentDialog } from "@/modules/payments/components/create-payment-dialog";
import { CreateSessionDialog } from "@/modules/sessions/components/create-session-dialog";

import { packageNames } from "@/shared/constants/packages";
import { formatCurrency, formatPackageDate } from "@/shared/utils/format";

interface PackagesListProps {
  clientId: string;
  packages: {
    id: string;
    type: PackageType;
    cost: number;
    paid: number;
    debt: number;
    sessionsCompleted: number;
    sessionsTotal: number;
    startDate: Date;
    status: PackageStatus;
  }[];
}

export function PackagesList({ clientId, packages }: PackagesListProps) {
  const [selectedPackage, setSelectedPackage] = useState<
    (typeof packages)[0] | null
  >(null);

  const [openAddPayment, setOpenAddPayment] = useState(false);
  const [openAddSession, setOpenAddSession] = useState(false);
  const [openEditPackage, setOpenEditPackage] = useState(false);
  const [openDeletePackage, setOpenDeletePackage] = useState(false);

  // Use a derived state for the currently selected package's ID to safeguard against null
  const selectedPackageId = selectedPackage?.id || "";

  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader className="bg-muted sticky top-0">
          <TableRow>
            <TableHead className="p-4">Tipo de paquete</TableHead>
            <TableHead>Costo</TableHead>
            <TableHead>Pagado</TableHead>
            <TableHead>Adeudo</TableHead>
            <TableHead>Sesiones</TableHead>
            <TableHead>Fecha de Inicio</TableHead>
            <TableHead className="w-[148px] pl-4">Estado</TableHead>
            <TableHead className="text-right pr-6">Acciones</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {packages.map((pkg) => (
            <TableRow key={pkg.id}>
              <TableCell className="font-medium p-6">
                {packageNames[pkg.type] || pkg.type}
              </TableCell>
              <TableCell>{formatCurrency(pkg.cost)}</TableCell>
              <TableCell className="text-green-600 dark:text-green-400 font-semibold">
                {formatCurrency(pkg.paid)}
              </TableCell>
              {/* add font medium */}
              <TableCell
                className={
                  pkg.debt > 0
                    ? "text-destructive font-medium"
                    : "font-medium text-blue-500 dark:text-blue-300"
                }
              >
                {pkg.debt === 0 ? "Pagado" : formatCurrency(pkg.debt)}
              </TableCell>
              <TableCell>
                {pkg.sessionsCompleted} / {pkg.sessionsTotal}
              </TableCell>
              <TableCell>{formatPackageDate(pkg.startDate)}</TableCell>
              <TableCell>
                <div className="flex gap-2">
                  {(() => {
                    const isActive = pkg.status === "Activo";
                    const isFinished = pkg.status === "Terminado";
                    const hasDebt = pkg.cost - pkg.paid > 0;

                    // Estado del Paquete
                    const StatusIcon = isActive ? IconCircleCheckFilled : CircleCheckBig; // Puedes cambiar el icono de "Terminado" si quieres

                    return (
                      <>
                        <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
                          <StatusIcon
                            className={cn({
                              "text-green-500 dark:text-emerald-400": isActive,
                              "": isFinished,
                            })}
                          />
                          {pkg.status}
                        </Badge>

                        {/* Estado de Pago */}
                        {/* Estado de Pago */}
                        {(() => {
                          const PaymentIcon = hasDebt ? IconXboxXFilled : IconCircleCheckFilled;
                          return (
                            <Badge variant="outline" className="gap-1.5 p-4 py-2 text-sm">
                              <PaymentIcon
                                className={cn({
                                  "text-blue-500 dark:text-cyan-400": !hasDebt,
                                  "text-destructive dark:text-pink-500": hasDebt
                                })}
                              />
                              {hasDebt ? "Adeudo" : "Pagado"}
                            </Badge>
                          );
                        })()}
                      </>
                    );
                  })()}
                </div>
              </TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 w-8 p-0">
                      <span className="sr-only">Abrir menú</span>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Acciones</DropdownMenuLabel>
                    <DropdownMenuItem
                      onClick={() => {
                        setSelectedPackage(pkg);
                        setOpenAddPayment(true);
                      }}
                    >
                      <DollarSign className="mr-2 h-4 w-4" />
                      Agregar pago
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={pkg.sessionsCompleted >= pkg.sessionsTotal}
                      onClick={() => {
                        if (pkg.sessionsCompleted >= pkg.sessionsTotal) {
                          return;
                        }
                        setSelectedPackage(pkg);
                        setOpenAddSession(true);
                      }}
                    >
                      <CalendarCheck className="mr-2 h-4 w-4" />
                      Agregar asistencia
                      {pkg.sessionsCompleted >= pkg.sessionsTotal && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          (Límite alcanzado)
                        </span>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setSelectedPackage(pkg);
                        setOpenEditPackage(true);
                      }}
                    >
                      <Edit className="mr-2 h-4 w-4" />
                      Editar paquete
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => {
                        setSelectedPackage(pkg);
                        setOpenDeletePackage(true);
                      }}
                    >
                      <Trash2 className="mr-2 h-4 w-4 text-destructive" />
                      Eliminar paquete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
          {packages.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={8}
                className="text-center py-8 text-muted-foreground"
              >
                No hay paquetes registrados
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <CreatePaymentDialog
        key={`payment-${selectedPackage?.id || "none"}`}
        packageId={selectedPackage?.id || null}
        open={openAddPayment}
        onOpenChange={setOpenAddPayment}
      />

      <CreateSessionDialog
        key={`session-${selectedPackage?.id || "none"}`}
        packageId={selectedPackage?.id || null}
        open={openAddSession}
        onOpenChange={setOpenAddSession}
      />

      <EditPackageDialog
        package={selectedPackage}
        clientId={clientId}
        open={openEditPackage}
        onOpenChange={setOpenEditPackage}
      />

      <DeletePackageDialog
        packageId={selectedPackage?.id}
        clientId={clientId}
        open={openDeletePackage}
        onOpenChange={setOpenDeletePackage}
      />
    </div>
  );
}
