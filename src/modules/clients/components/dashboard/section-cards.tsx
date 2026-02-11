import {
  IconTrendingDown,
  IconTrendingUp,
  IconUser,
} from "@tabler/icons-react";

import { Badge } from "@/core/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/core/ui/card";

interface SectionCardsProps {
  stats: {
    activeClients: number;
    totalClients: number;
    monthlyEarnings: number;
    todaySessions: number;
    todayPending: number;
    todayAttended: number;
  };
}

export function SectionCards({ stats }: SectionCardsProps) {
  const formattedEarnings = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(stats.monthlyEarnings);

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @lg/main:grid-cols-2 @3xl/main:grid-cols-3">
      <Card className="@container/card">
        <CardHeader>
          {/* Clients.estatus Cliente: Activo */}
          <CardDescription>Pacientes activos</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {stats.activeClients}/{stats.totalClients}{" "}
            {stats.activeClients === 1 ? "Paciente" : "Pacientes"}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              +0%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Fuerte retención de clientes <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Basado en el estatus actual
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          {/* Sumatoria de Clients.precioSesiones */}
          <CardDescription>Ganancias del mes</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formattedEarnings} MXN
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              +0%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Ingresos de este mes <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">Ver detalle de pagos</div>
        </CardFooter>
      </Card>
      <Card className="@container/card col-span-1 @lg/main:col-span-2 @3xl/main:col-span-1 transition-all">
        <CardHeader className="relative @lg/main:flex @lg/main:flex-col @lg/main:items-center @lg/main:text-center @3xl/main:grid @3xl/main:items-start @3xl/main:text-left">
          <CardDescription>Sesiones para hoy</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {stats.todayAttended}/{stats.todaySessions}{" "}
            {stats.todaySessions === 1 ? "Sesión" : "Sesiones"} Hoy
          </CardTitle>
          <CardAction className="@lg/main:absolute @lg/main:top-0 @lg/main:right-6 @3xl/main:static">
            <Badge variant="outline">
              <IconUser />
              {stats.todaySessions}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm @lg/main:items-center @3xl/main:items-start">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Sesiones programadas <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">Revisar agenda</div>
        </CardFooter>
      </Card>
      {/* <Card className="@container/card">
          <CardHeader>
            <CardDescription>Mensaje del día</CardDescription>
            <CardTitle className="text-xl font-medium tracking-tight mt-1 leading-tight @[350px]/card:text-2xl">
              "{todayQuote}"
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="text-primary border-primary/20">
                Inspiración
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1.5 text-sm">
            <div className="line-clamp-1 flex gap-2 font-medium">
              Mantente motivado <IconTrendingUp className="size-4" />
            </div>
            <div className="text-muted-foreground">
              Centro CAF Acámbaro
            </div>
          </CardFooter>
        </Card> */}
    </div>
  );
}
