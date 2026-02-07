"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { updateSessionStatus } from "../actions/update-session-status";

/**
 * Hook for handling quick session status updates (Asistida/Cancelada).
 * Encapsulates the server action call, loading state, and user feedback.
 */
export function useSessionStatus() {
  const [isPending, startTransition] = useTransition();

  const updateStatus = (sessionId: string, status: "Asistida" | "Cancelada") => {
    startTransition(async () => {
      const result = await updateSessionStatus({
        sessionId,
        status,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(
        status === "Asistida"
          ? "Sesión marcada como asistida"
          : "Sesión cancelada. Espacio liberado para nueva sesión."
      );
    });
  };

  return { isPending, updateStatus };
}
