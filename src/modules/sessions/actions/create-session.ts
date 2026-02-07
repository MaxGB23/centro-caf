"use server";

import { revalidatePath } from "next/cache";

import { validateEditorOrAdmin } from "@/core/auth/guards";
import {
  type SessionRecord,
  SessionStatus,
} from "@/core/db/generated/prisma/client";
import prisma from "@/core/db/prisma";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import { getErrorMessage } from "@/core/errors/error-mapping";
import { handleActionError } from "@/core/errors/handle-action-error";
import { packageSessionLimits } from "@/shared/constants/packages";
import { parseCDMXToUTC } from "@/shared/utils/date-helpers";
import type { ActionResult } from "@/types";
import { createSessionFormSchema, type CreateSessionActionInput } from "../schemas";
import { calculateUsedSlots, getPackageSessionsTotal } from "@/shared/utils/package-utils";

export async function createSession(data: CreateSessionActionInput): Promise<ActionResult<SessionRecord>> {
  const result = createSessionFormSchema.safeParse(data);

  if (!result.success) {
    return {
      success: false,
      code: APP_ERROR_CODES.VALIDATION_ERROR,
      error: getErrorMessage(APP_ERROR_CODES.VALIDATION_ERROR),
    };
  }

  try {
    await validateEditorOrAdmin();

    const { packageId, sessionDate, sessionTime, status } = result.data; // Now strings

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

    const maxSessions = getPackageSessionsTotal(clientPackage.packageType);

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
        sessionDate: parseCDMXToUTC(sessionDate, sessionTime), // ✅ Safe helper usage
        status,
      },
    });

    revalidatePath(`/dashboard/cliente/${realClientId}`);

    return { success: true, data: session };
  } catch (error: any) {
    return handleActionError(error);
  }
}
