"use client";

import { CheckCircle, XCircle } from "lucide-react";

import { Button } from "@/core/ui/button";
import { Label } from "@/core/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/core/ui/tooltip";

import { isBrowserLocalTodayOrPast, isPastDate } from "@/shared/utils/date-helpers";
import {
  formatSessionDateFull,
  formatSessionDateShort,
  formatSessionTime12h,
} from "@/shared/utils/format";

interface NextSessionDisplayProps {
  activePackage: {
    sessionsRemaining: number;
    nextSessionDate: Date | null;
    nextSessionId?: string | null;
  };
  isPending: boolean;
  onUpdateStatus: (sessionId: string, status: "Asistida" | "Cancelada") => void;
}

export function NextSessionDisplay({
  activePackage,
  isPending,
  onUpdateStatus,
}: NextSessionDisplayProps) {
  // Early returns for edge cases
  if (activePackage.sessionsRemaining === 0) {
    return (
      <div>
        <Label className="text-muted-foreground text-sm">Próxima sesión</Label>
        <div className="mt-1">
          <span className="text-blue-500 dark:text-blue-300 font-semibold">
            No quedan restantes
          </span>
        </div>
      </div>
    );
  }

  if (!activePackage.nextSessionDate) {
    return (
      <div>
        <Label className="text-muted-foreground text-sm">Próxima sesión</Label>
        <div className="mt-1">
          <span className="text-destructive font-semibold">Sin programar</span>
        </div>
      </div>
    );
  }

  // Main logic: Session exists and is scheduled
  const sessionDate = new Date(activePackage.nextSessionDate);
  const isOverdue = isPastDate(sessionDate);

  // Separate conditions for each action:
  // - "Asistida" only makes sense for today or past sessions
  // - "Cancelada" should be available for ANY pending session (including future)
  const canMarkAttended =
    activePackage.nextSessionId && isBrowserLocalTodayOrPast(sessionDate);
  const canCancel = activePackage.nextSessionId; // Always allow canceling pending sessions

  return (
    <div>



      {/* <div className="flex items-center gap-2"> */}
      <Label className="text-muted-foreground">Próxima sesión</Label>

      {/* </div> */}

      <div className="flex md:block lg:flex items-center gap-1 mt-2">

        <div>
          {/* Short format: visible on screens < lg */}
          <span
            className={`xl:hidden capitalize font-semibold ${isOverdue ? "text-destructive" : "text-blue-500 dark:text-blue-300"}`}
          >
            {formatSessionDateShort(sessionDate)}
            <span className="font-normal text-muted-foreground mx-1 text-[15px]">
              ({formatSessionTime12h(sessionDate)})
            </span>
          </span>

          {/* Full format: visible on lg screens and above */}
          <span
            className={`hidden xl:inline capitalize font-semibold ${isOverdue ? "text-destructive" : "text-blue-500 dark:text-blue-300"}`}
          >
            {formatSessionDateFull(sessionDate)}
            <span className="font-normal text-muted-foreground mx-1 text-[15px]">
              ({formatSessionTime12h(sessionDate)})
            </span>
          </span>
        </div>



        <div>
          {(canMarkAttended || canCancel) && (
            <div className="flex gap-2 ">
              {canMarkAttended && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      className="p-0! h-6!  hover:text-blue-600 dark:hover:text-green-300 hover:bg-transparent dark:hover:bg-transparent"
                      onClick={() =>
                        onUpdateStatus(activePackage.nextSessionId!, "Asistida")
                      }
                      disabled={isPending}
                    >
                      <CheckCircle className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Marcar como asistida</TooltipContent>
                </Tooltip>
              )}
              {canCancel && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      className="p-0! h-6! hover:text-destructive hover:bg-transparent dark:hover:bg-transparent"
                      onClick={() =>
                        onUpdateStatus(activePackage.nextSessionId!, "Cancelada")
                      }
                      disabled={isPending}
                    >
                      <XCircle className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Cancelar sesión (Libera cupo)
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          )}
        </div>
      </div>




    </div>
  );
}
