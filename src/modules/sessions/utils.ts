import {
  getBrowserLocalInputValue,
  formatToLocalInputTime,
  formatToLocalInputDate,
} from "@/shared/utils/date-helpers";
import type {
  CreateSessionFormValues,
  UpdateSessionFormValues,
  SessionStatus,
} from "./schemas";

export function getCreateSessionDefaults(packageId: string): CreateSessionFormValues {
  return {
    packageId,
    sessionDate: getBrowserLocalInputValue(),
    sessionTime: formatToLocalInputTime(new Date()),
    status: "Pendiente",
    notes: "",
  };
}

export function getUpdateSessionDefaults(session: {
  date: Date | null;
  status: string;
}): UpdateSessionFormValues {
  const dateObj = new Date(session.date || new Date());
  return {
    sessionDate: formatToLocalInputDate(dateObj),
    sessionTime: formatToLocalInputTime(dateObj),
    status: session.status as SessionStatus,
  };
}
