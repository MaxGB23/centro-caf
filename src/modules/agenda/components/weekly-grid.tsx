"use client";

import { useQueryState } from "nuqs";
import { format, addWeeks, subWeeks, startOfWeek, addDays, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import type { AgendaSlot } from "../queries/get-weekly-slots";
import { Button } from "@/core/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCDMXParts } from "@/shared/utils/date-helpers";

import { ClientSearchDialog } from "./client-search-dialog";
import { useState } from "react";

interface WeeklyGridProps {
  slots: AgendaSlot[];
  currentDateStr: string;
}

export function WeeklyGrid({ slots, currentDateStr }: WeeklyGridProps) {
  const [date, setDate] = useQueryState("date", { defaultValue: currentDateStr });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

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

  const currentWeek = () => {
    // Usamos getCDMXParts para asegurar qué día es "hoy" en CDMX
    const parts = getCDMXParts();
    const todayStr = `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
    setDate(todayStr);
  };

  /**
   * Helper that compares a local Date boundary (day) with the Agenda slot.
   * We parse the Agenda slot (which is theoretically UTC but represents CDMX absolute)
   * into its string components.
   */
  const getSlot = (day: Date, hour: number) => {
    const dayStr = format(day, "yyyy-MM-dd");

    return slots.find(s => {
      // Safely extract CDMX-relative parts using the backend date directly
      // Note: We use Intl because the backend date is stored natively and might shift if cast locally.
      const d = new Date(s.date);
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Mexico_City", // matches CDMX_OFFSET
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
    });
  };

  const handleSlotClick = (day: Date, hour: number) => {
    const slot = getSlot(day, hour);
    if (!slot) {
      setSelectedDate(format(day, "yyyy-MM-dd"));
      setSelectedTime(`${hour.toString().padStart(2, "0")}:00`);
      setDialogOpen(true);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold capitalize">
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
        <div className="min-w-[800px] border rounded-lg bg-background grid" style={{ gridTemplateColumns: "80px repeat(6, 1fr)" }}>
          {/* Header (M-S) */}
          <div className="border-b border-r bg-muted p-3 font-medium text-center text-sm text-muted-foreground flex items-center justify-center">
            Hora
          </div>
          {weekDays.map((day, i) => (
            <div key={day.toISOString()} className={`border-b bg-muted p-3 font-medium text-center capitalize ${i !== 5 ? "border-r" : ""}`}>
              {format(day, "EEEE d", { locale: es })}
            </div>
          ))}

          {/* Rows */}
          {hours.map((hour, rowIndex) => (
            <div key={hour} className="contents">
              <div className={`border-r p-2 text-center text-sm font-medium text-muted-foreground flex items-center justify-center ${rowIndex !== hours.length - 1 ? "border-b" : ""}`}>
                {hour}:00
              </div>
              {weekDays.map((day, colIndex) => {
                const slot = getSlot(day, hour);
                const isLastRow = rowIndex === hours.length - 1;
                const isLastCol = colIndex === 5;

                return (
                  <div
                    key={`${day}-${hour}`}
                    onClick={() => handleSlotClick(day, hour)}
                    className={`p-1.5 min-h-[60px] cursor-pointer hover:bg-neutral-50 transition-colors ${!isLastRow ? "border-b" : ""} ${!isLastCol ? "border-r" : ""}`}
                  >
                    {slot ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-red-50 border border-red-200 text-red-700 text-xs p-2 rounded-md w-full h-full flex flex-col justify-center items-center font-medium shadow-sm transition-all hover:bg-red-100"
                      >
                        <span className="line-clamp-2 text-center px-1" title={slot.clientName}>{slot.clientName}</span>
                      </div>
                    ) : (
                      <div className="text-transparent hover:text-muted-foreground/40 flex items-center justify-center h-full w-full text-xs font-medium">
                        Libre
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <ClientSearchDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        selectedDateStr={selectedDate}
        selectedTimeStr={selectedTime}
      />
    </div>
  );
}
