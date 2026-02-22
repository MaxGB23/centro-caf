"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import { parseCDMXToUTC } from "@/shared/utils/date-helpers";
import type { ActionResult } from "@/types";
import { createSessionFormSchema, type CreateSessionActionInput, type SessionPrisma } from "../schemas";
import { calculateUsedSlots } from "@/shared/utils/package-utils";
import { getCachedPackageDefinitions } from "@/modules/package-definitions/queries/get-cached-package-definitions";

export async function createSession(input: CreateSessionActionInput): Promise<ActionResult<SessionPrisma>> {
  const result = createSessionFormSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { packageId, sessionDate, sessionTime, status, skipWarningCodes } = result.data;

    // Obtener el paquete para verificar el tipo y las sesiones existentes
    const clientPackage = await prisma.clientPackage.findUnique({
      where: { id: packageId },
      include: {
        sessions: true,
      },
    });

    if (!clientPackage) {
      return {
        success: false,
        code: APP_ERROR_CODES.PACKAGE_NOT_FOUND,
        error: getErrorMessage(APP_ERROR_CODES.PACKAGE_NOT_FOUND),
      };
    }

    const realClientId = clientPackage.clientId;

    // ✅ Tarea 3: Validar "Solo una sesión pendiente"
    // Buscamos si el cliente tiene OTRA sesión pendiente en CUALQUIER paquete
    if (status === "Pendiente" && !skipWarningCodes?.includes(APP_ERROR_CODES.PENDING_SESSION_EXISTS)) {
      const pendingSession = await prisma.sessionRecord.findFirst({
        where: {
          clientPackage: { clientId: realClientId },
          status: "Pendiente",
        },
        select: { sessionDate: true, id: true },
        orderBy: { sessionDate: "asc" }, // ✅ Mostrar la sesión más cercana en el tiempo
      });

      if (pendingSession) {
        return {
          success: false,
          warning: {
            code: APP_ERROR_CODES.PENDING_SESSION_EXISTS,
            message: getErrorMessage(APP_ERROR_CODES.PENDING_SESSION_EXISTS),
            data: {
              existingSessionDate: pendingSession.sessionDate,
              existingSessionId: pendingSession.id,
            },
          },
        };
      }
    } else if (skipWarningCodes?.includes(APP_ERROR_CODES.PENDING_SESSION_EXISTS)) {
      console.info(
        `[AUDIT] Session forced creation (Skipped Pending Session Warning). Package: ${packageId}, Date: ${sessionDate}`,
      );
    }

    // ✅ Fase 1: Validar conflicto de horario (Double Booking por Bloque de 1 hora)
    // El flag `skipWarningCode` permite saltar esta validación si el usuario ya aceptó el empalme.
    const sessionDateUTC = parseCDMXToUTC(sessionDate, sessionTime);

    if (!skipWarningCodes?.includes(APP_ERROR_CODES.SCHEDULE_CONFLICT)) {
      const [hour] = sessionTime.split(":");
      const startOfHourUTC = parseCDMXToUTC(sessionDate, `${hour}:00`);
      const endOfHourUTC = parseCDMXToUTC(sessionDate, `${hour}:59`);

      const conflictingSession = await prisma.sessionRecord.findFirst({
        where: {
          sessionDate: {
            gte: startOfHourUTC,
            lte: endOfHourUTC,
          },
          status: { in: ["Pendiente", "Asistida"] },
        },
        select: {
          id: true,
          sessionDate: true,
          clientPackage: {
            select: { client: { select: { name: true } } },
          },
        },
      });

      if (conflictingSession) {
        return {
          success: false,
          warning: {
            code: APP_ERROR_CODES.SCHEDULE_CONFLICT,
            message: getErrorMessage(APP_ERROR_CODES.SCHEDULE_CONFLICT),
            data: {
              existingSessionDate: conflictingSession.sessionDate,
              clientName: conflictingSession.clientPackage.client.name,
            },
          },
        };
      }
    } else if (skipWarningCodes?.includes(APP_ERROR_CODES.SCHEDULE_CONFLICT)) {
      console.info(
        `[AUDIT] Session forced creation (Double Booking). Package: ${packageId}, Date: ${sessionDateUTC.toISOString()}`,
      );
    }

    // Dynamic sessions limit
    const definitions = await getCachedPackageDefinitions();
    const pkgDef = definitions.find(d => d.id === clientPackage.packageType);
    const maxSessions = pkgDef ? pkgDef.sessions : 0;

    // ✅ CHANGED: Only count Asistida + Pendiente (Exclude Cancelada)
    const currentUsedSlots = calculateUsedSlots(clientPackage.sessions);

    // Validar que no se exceda el límite de sesiones
    if (currentUsedSlots >= maxSessions) {
      return {
        success: false,
        code: APP_ERROR_CODES.MAX_SESSIONS_REACHED,
        error: getErrorMessage(APP_ERROR_CODES.MAX_SESSIONS_REACHED),
      };
    }

    const session = await prisma.sessionRecord.create({
      data: {
        clientPackageId: packageId,
        sessionNumber: currentUsedSlots + 1,
        sessionDate: sessionDateUTC,
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`);

    return { success: true, data: session };
  } catch (error: any) {
    return handleActionError(error);
  }
}
