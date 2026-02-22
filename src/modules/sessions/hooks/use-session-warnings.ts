"use client";

import { useState } from "react";
import { APP_ERROR_CODES } from "@/core/errors/error-codes";
import type { ActionWarning } from "@/types";

export interface PendingWarningData {
  date: string;
}

export interface ConflictWarningData {
  date: string;
  clientName: string;
}

export interface SessionWarningsState {
  pending: PendingWarningData | null;
  conflict: ConflictWarningData | null;
}

/**
 * Encapsulates the "bypassable warnings" state machine for createSession / updateSession.
 *
 * Usage:
 *   const { warnings, bypassedCodes, handleWarning, bypassWarning, clearWarnings } = useSessionWarnings();
 *
 *   const result = await createSession({ ..., skipWarningCodes: bypassedCodes });
 *   if (result.warning) return handleWarning(result.warning); // decides which modal to open
 *
 * Then in JSX:
 *   <ConfirmPendingSessionDialog open={!!warnings.pending} onConfirm={() => bypassWarning(APP_ERROR_CODES.PENDING_SESSION_EXISTS)} ... />
 *   <ConfirmScheduleConflictDialog open={!!warnings.conflict} onConfirm={() => bypassWarning(APP_ERROR_CODES.SCHEDULE_CONFLICT)} ... />
 */
export function useSessionWarnings() {
  const [warnings, setWarnings] = useState<SessionWarningsState>({ pending: null, conflict: null });
  const [bypassedCodes, setBypassedCodes] = useState<string[]>([]);

  /**
   * Call this when the server action returns a warning.
   * It decides which confirmation dialog to open based on the warning code.
   */
  function handleWarning(warning: ActionWarning) {
    if (warning.code === APP_ERROR_CODES.PENDING_SESSION_EXISTS) {
      setWarnings((prev) => ({
        ...prev,
        pending: { date: warning.data?.existingSessionDate },
      }));
      return;
    }

    if (warning.code === APP_ERROR_CODES.SCHEDULE_CONFLICT) {
      setWarnings((prev) => ({
        ...prev,
        // Close pending dialog if it was open (cascade scenario)
        pending: null,
        conflict: {
          date: warning.data?.existingSessionDate,
          clientName: warning.data?.clientName,
        },
      }));
      return;
    }
  }

  /**
   * Call this when the user confirms bypassing a specific warning.
   * Adds the code to bypassedCodes so the next submitAction call skips that check.
   * Also closes the respective confirm dialog.
   */
  function bypassWarning(code: string) {
    setBypassedCodes((prev) => [...prev, code]);

    // Close the dialog that was just confirmed
    if (code === APP_ERROR_CODES.PENDING_SESSION_EXISTS) {
      setWarnings((prev) => ({ ...prev, pending: null }));
    }
    if (code === APP_ERROR_CODES.SCHEDULE_CONFLICT) {
      setWarnings((prev) => ({ ...prev, conflict: null }));
    }
  }

  /** Close a specific warning dialog without bypassing (i.e. the user just dismissed it). */
  function closeWarning(type: "pending" | "conflict") {
    setWarnings((prev) => ({ ...prev, [type]: null }));
  }

  /** Reset all warnings and bypassed codes (call when dialog closes or on success). */
  function clearWarnings() {
    setWarnings({ pending: null, conflict: null });
    setBypassedCodes([]);
  }

  return {
    warnings,
    bypassedCodes,
    handleWarning,
    bypassWarning,
    closeWarning,
    clearWarnings,
  };
}
