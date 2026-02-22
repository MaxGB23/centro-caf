import prisma from "@/core/db/prisma";

export interface AgendaSlot {
  id: string;
  date: Date;
  status: "Pendiente" | "Asistida";
  clientName: string;
  clientId: string;
}

export async function getWeeklySlots(
  startDateUTC: Date,
  endDateUTC: Date,
): Promise<AgendaSlot[]> {
  const sessions = await prisma.sessionRecord.findMany({
    where: {
      sessionDate: {
        gte: startDateUTC,
        lte: endDateUTC,
      },
      status: {
        in: ["Pendiente", "Asistida"],
      },
    },
    select: {
      id: true,
      sessionDate: true,
      status: true,
      clientPackage: {
        select: {
          client: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      sessionDate: "asc",
    },
  });

  return sessions.map((s) => ({
    id: s.id,
    date: s.sessionDate as Date,
    status: s.status as "Pendiente" | "Asistida",
    clientName: s.clientPackage.client.name,
    clientId: s.clientPackage.client.id,
  }));
}
