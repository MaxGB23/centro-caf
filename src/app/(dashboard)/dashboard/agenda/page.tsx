import { Suspense } from "react";
import { WeeklyGrid } from "@/modules/agenda/components/weekly-grid";
import { getWeeklySlots } from "@/modules/agenda/queries/get-weekly-slots";
import { getCDMXParts, parseCDMXToUTC } from "@/shared/utils/date-helpers";
import { startOfWeek, addDays, format, parseISO, isValid } from "date-fns";

export const metadata = {
  title: "Agenda y Disponibilidad",
  description: "Visor semanal de ocupación para Centro CAF",
};

interface AgendaPageProps {
  searchParams: Promise<{ date?: string }>;
}

export default async function AgendaPage({ searchParams }: AgendaPageProps) {
  const params = await searchParams;
  const initialDateStr = params.date || getTodayCDMXStr();

  // Validate the parameter
  const parsedDate = parseISO(initialDateStr);
  const targetDate = isValid(parsedDate) ? parsedDate : parseISO(getTodayCDMXStr());

  // Compute boundaries for the week (Monday to Saturday) based on the target date.
  const weekStart = startOfWeek(targetDate, { weekStartsOn: 1 });
  const weekEnd = addDays(weekStart, 5); // Monday + 5 days = Saturday

  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const weekEndStr = format(weekEnd, "yyyy-MM-dd");

  const startDateUTC = parseCDMXToUTC(weekStartStr, "00:00");
  const endDateUTC = parseCDMXToUTC(weekEndStr, "23:59");

  const slots = await getWeeklySlots(startDateUTC, endDateUTC);

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Agenda</h2>
      </div>

      <p className="text-muted-foreground">
        Visualiza los espacios disponibles y las citas agendadas para esta semana.
      </p>

      <Suspense fallback={<div className="h-[600px] w-full rounded-md border bg-muted animate-pulse" />}>
        <WeeklyGrid slots={slots} currentDateStr={format(targetDate, "yyyy-MM-dd")} />
      </Suspense>
    </div>
  );
}

function getTodayCDMXStr() {
  const parts = getCDMXParts();
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`;
}
