"use client";

import { useQueryState } from "nuqs";
import { format, addWeeks, subWeeks, startOfWeek, addDays, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import type { AgendaSlot } from "../queries/get-weekly-slots";
import { Button } from "@/core/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCDMXDateTimeParts } from "@/shared/utils/date-helpers";

import { Popover, PopoverContent, PopoverTrigger } from "@/core/ui/popover";
import { ClientSearchDialog } from "./client-search-dialog";
import { useState } from "react";
import { CheckCircle, XCircle, Edit, User, Clock } from "lucide-react";
import Link from "next/link";
import { useSessionStatus } from "../../sessions/hooks/use-session-status";
import { EditSessionDialog } from "../../sessions/components/edit-session-dialog";
import { CreateSessionExpressDialog } from "./create-session-express-dialog";

interface WeeklyGridProps {
  slots: AgendaSlot[];
  currentDateStr: string;
}

export function WeeklyGrid({ slots, currentDateStr }: WeeklyGridProps) {
  const [date, setDate] = useQueryState("date", { defaultValue: currentDateStr, shallow: false });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [editingSession, setEditingSession] = useState<{ id: string; date: Date | null; status: string } | null>(null);
  const [expressDialogData, setExpressDialogData] = useState<{ clientId: string; clientName: string; packageId: string; packageName: string } | null>(null);
  const { isPending, updateStatus } = useSessionStatus();

  const currentDate = parseISO(date);

  // Lunes a Sábado
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 }); // 1 = Monday
  const weekDays = Array.from({ length: 6 }).map((_, i) => addDays(weekStart, i));

  // Horas operativas: 9 AM - 8 PM
  const hours = Array.from({ length: 12 }).map((_, i) => i + 9);

  const prevWeek = () => {
    setDate(format(subWeeks(currentDate, 1), "yyyy-MM-dd"));
  };

  const nextWeek = () => {
    setDate(format(addWeeks(currentDate, 1), "yyyy-MM-dd"));
  };

  // Usamos getCDMXDateTimeParts para asegurar qué día es "hoy" y qué "hora" es en CDMX
  const dateTimeParts = getCDMXDateTimeParts();
  const todayStr = `${dateTimeParts.year}-${String(dateTimeParts.month).padStart(2, "0")}-${String(dateTimeParts.day).padStart(2, "0")}`;
  const currentHourNum = dateTimeParts.hour;

  const currentWeek = () => {
    setDate(todayStr);
  };

  /**
   * Helper that compares a local Date boundary (day) with the Agenda slot.
   * We parse the Agenda slot (which is theoretically UTC but represents CDMX absolute)
   * into its string components.
   */
  const getSlots = (day: Date, hour: number) => {
    const dayStr = format(day, "yyyy-MM-dd");

    return slots.filter(s => {
      const d = new Date(s.date);
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Mexico_City",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });

      const parts = formatter.formatToParts(d);
      const val = (type: string) => parts.find(p => p.type === type)?.value;

      const slotDateStr = `${val("year")}-${val("month")}-${val("day")}`;
      const slotHour = parseInt(val("hour") || "0", 10);

      return slotDateStr === dayStr && slotHour === hour;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const handleSlotClick = (day: Date, hour: number) => {
    const cellSlots = getSlots(day, hour);
    if (cellSlots.length < 2) {
      setSelectedDate(format(day, "yyyy-MM-dd"));
      // Se prellena la hora base. Ejemplo 11:00.
      setSelectedTime(`${hour.toString().padStart(2, "0")}:00`);
      setDialogOpen(true);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          Semana del {format(weekStart, "d 'de' MMMM", { locale: es })}
        </h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={currentWeek}>Hoy</Button>
          <Button variant="outline" size="icon" onClick={prevWeek}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={nextWeek}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="min-w-[800px] border rounded-lg overflow-hidden bg-background grid" style={{ gridTemplateColumns: "80px repeat(6, 1fr)" }}>
          {/* Header (M-S) */}
          <div className="border-b border-r bg-muted p-3 font-medium text-center text-sm text-muted-foreground flex items-center justify-center">
            Hora
          </div>
          {weekDays.map((day, i) => {
            const isToday = format(day, "yyyy-MM-dd") === todayStr;
            return (
              <div key={day.toISOString()} className={`border-b p-3 font-medium text-center capitalize ${isToday ? "bg-blue-500/10 text-primary dark:bg-primary/20" : "bg-muted text-foreground"} ${i !== 5 ? "border-r" : ""}`}>
                {isToday ? "Hoy" : format(day, "EEEE d", { locale: es })}
              </div>
            );
          })}

          {/* Rows */}
          {hours.map((hour, rowIndex) => {
            const isCurrentHourRow = hour === currentHourNum && weekDays.some(day => format(day, "yyyy-MM-dd") === todayStr);

            return (
              <div key={hour} className="contents">
                <div className={`border-r p-2 text-center text-sm flex items-center justify-center font-medium ${rowIndex !== hours.length - 1 ? "border-b" : ""} ${isCurrentHourRow ? "bg-blue-500/10 dark:bg-primary/10" : "text-muted-foreground"}`}>
                  {isCurrentHourRow ? "Ahora" : `${hour > 12 ? hour - 12 : hour}:00`}
                </div>
                {weekDays.map((day, colIndex) => {
                  const cellSlots = getSlots(day, hour).slice(0, 2); // Limit to 2 per block
                  const isLastRow = rowIndex === hours.length - 1;
                  const isLastCol = colIndex === 5;
                  const isToday = format(day, "yyyy-MM-dd") === todayStr;
                  const bgClass = isToday
                    ? ""
                    : "bg-background hover:bg-neutral-50 dark:bg-background dark:hover:bg-muted/20";

                  return (
                    <div
                      key={`${day}-${hour}`}
                      onClick={() => handleSlotClick(day, hour)}
                      className={`p-1.5 pb-4 min-h-[60px] cursor-pointer transition-colors ${bgClass} ${!isLastRow ? "border-b" : ""} ${!isLastCol ? "border-r" : ""}`}
                    >
                      {cellSlots.length > 0 ? (
                        <div className="flex flex-col gap-1 w-full h-full">
                          {cellSlots.map((slot) => {
                            const isPendiente = slot.status === "Pendiente";

                            // Convert time to CDMX HH:mm for display
                            const timeFormatter = new Intl.DateTimeFormat("en-US", {
                              timeZone: "America/Mexico_City",
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: true,
                            });
                            const slotTimeStr = timeFormatter.format(new Date(slot.date));

                            return (
                              <Popover key={slot.id}>
                                <PopoverTrigger asChild>
                                  <div
                                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                                    className={`relative mb-0.5 border text-[11px] p-2 py-3 rounded-md w-full flex-1 flex flex-col justify-center items-start font-medium shadow-sm transition-all overflow-hidden cursor-pointer ${isPendiente
                                      ? "bg-yellow-500/10 border-yellow-500/20 hover:bg-yellow-500/15 dark:bg-yellow-500/5 dark:border-yellow-500/10"
                                      : "bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/15 dark:bg-blue-500/5 dark:border-blue-500/10"
                                      }`}
                                  >
                                    {/* Lateral Indicator */}
                                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${isPendiente ? "bg-yellow-400" : "bg-blue-500"}`} />

                                    <div className="pl-1.5 flex flex-col w-full text-left leading-snug gap-1">
                                      <span className={`uppercase text-[10px] font-bold tracking-wider ${isPendiente ? "text-amber-600 dark:text-yellow-300" : "text-blue-600 dark:text-cyan-400"}`}>
                                        {slot.status}
                                      </span>
                                      <span className="font-semibold text-sm text-foreground line-clamp-1">
                                        {slot.clientName}
                                      </span>
                                      <span className="text-muted-foreground text-[11px]">
                                        {slotTimeStr}
                                      </span>
                                    </div>
                                  </div>
                                </PopoverTrigger>
                                <PopoverContent className="w-56 sm:w-64 2xl:w-72 p-1 lg:p-2 lg:py-3 rounded-md" side="right" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
                                  <div className="flex flex-col">
                                    <div className="px-2 py-1.5">
                                      <h4 className="font-semibold leading-none text-[15px] truncate text-foreground">{slot.clientName}</h4>
                                      <div className="flex items-center text-[13px] text-muted-foreground mt-1.5">
                                        <Clock className="mr-1.5 size-3" />
                                        <span>{slotTimeStr} - <span className={`font-medium ${isPendiente ? "text-destructive dark:text-yellow-300" : "text-blue-600 dark:text-cyan-400"}`}>{slot.status}</span></span>
                                      </div>
                                    </div>

                                    <div className="h-px bg-border my-1 px-0" />

                                    {isPendiente && (
                                      <>
                                        <Button
                                          variant="ghost"
                                          className="w-full justify-start h-8 px-2 py-1.5 text-sm font-normal"
                                          disabled={isPending}
                                          onClick={() => updateStatus(slot.id, "Asistida")}
                                        >
                                          <CheckCircle className="mr-2 h-4 w-4 text-blue-500 dark:text-green-300" /> Marcar Asistida
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          className="w-full justify-start h-8 px-2 py-1.5 text-sm font-normal"
                                          disabled={isPending}
                                          onClick={() => updateStatus(slot.id, "Cancelada")}
                                        >
                                          <XCircle className="mr-2 h-4 w-4 text-destructive dark:brightness-115" /> Cancelar (libera cupo)
                                        </Button>
                                        <div className="h-px bg-border my-1" />
                                      </>
                                    )}

                                    <Button
                                      variant="ghost"
                                      className="w-full justify-start h-8 px-2 py-1.5 text-sm font-normal"
                                      disabled={isPending}
                                      onClick={() => {
                                        setEditingSession({
                                          id: slot.id,
                                          date: slot.date,
                                          status: slot.status
                                        });
                                      }}
                                    >
                                      <Edit className="mr-2 h-4 w-4 text-blue-500 dark:text-blue-300" /> Editar sesión
                                    </Button>

                                    <Link href={`/dashboard/cliente/${slot.clientId}`} prefetch={false} passHref className="w-full block">
                                      <Button variant="ghost" className="w-full justify-start h-8 px-2 py-1.5 text-sm font-normal">
                                        <User className="mr-2 h-4 w-4 text-blue-500 dark:text-blue-300" /> Ver perfil del cliente
                                      </Button>
                                    </Link>
                                  </div>
                                </PopoverContent>
                              </Popover>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-muted-foreground/40 hover:text-muted-foreground/70 dark:text-muted-foreground/30 dark:hover:text-muted-foreground/60 flex items-center justify-center h-full w-full text-xs font-medium">
                          Libre
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <ClientSearchDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        selectedDateStr={selectedDate}
        selectedTimeStr={selectedTime}
        onSelectClient={(client, packageId, packageName) => {
          setExpressDialogData({
            clientId: client.id,
            clientName: client.name,
            packageId,
            packageName
          });
        }}
      />

      {selectedDate && selectedTime && expressDialogData && (
        <CreateSessionExpressDialog
          open={!!expressDialogData}
          onOpenChange={(isOpen) => !isOpen && setExpressDialogData(null)}
          clientId={expressDialogData.clientId}
          clientName={expressDialogData.clientName}
          packageId={expressDialogData.packageId}
          packageName={expressDialogData.packageName}
          selectedDate={selectedDate}
          selectedTime={selectedTime}
          onSuccess={() => {
            // Optional: You could force a router.refresh() here if you want
            // but the server action inside already does revalidatePath
          }}
        />
      )}

      {editingSession && (
        <EditSessionDialog
          open={!!editingSession}
          onOpenChange={(open) => {
            if (!open) setEditingSession(null);
          }}
          session={editingSession}
        />
      )}
    </div>
  );
}
