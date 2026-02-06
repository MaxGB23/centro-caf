import { TIMEZONE_CDMX } from "./date-helpers";

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(amount);
};

export const formatCurrencyCompact = (amount: number) => {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

/**
 * Basic date formatting using CDMX timezone (default for the business).
 */
export const formatDate = (date: Date | string | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: TIMEZONE_CDMX,
  });
};

export const formatDateDMYShort = (date: Date | string | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TIMEZONE_CDMX,
  });
};

export const formatDateDMY = (date: Date | string | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: TIMEZONE_CDMX,
  });
};

/**
 * Basic time formatting using CDMX timezone.
 */
export const formatTime = (date: Date | string | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIMEZONE_CDMX,
  });
};

/**
 * Formats a session date in CDMX timezone with weekday.
 * Example: "sábado, 3 de ene"
 */
export const formatSessionDate = (date: Date | string | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: TIMEZONE_CDMX,
  });
};

/**
 * Formats a session time in CDMX timezone.
 * Example: "10:30"
 */
export const formatSessionTime = (date: Date | string | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIMEZONE_CDMX,
  });
};

/**
 * Formats a session time in CDMX timezone using 12h format.
 * Example: "10:30 a. m."
 */
export const formatSessionTime12h = (date: Date | string | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleTimeString("es-MX", {
    hour: "numeric",
    minute: "numeric",
    hour12: true,
    timeZone: TIMEZONE_CDMX,
  });
};
export const formatSessionDateFull = (date: Date | string | null) => {
  if (!date) return "—";

  const d = new Date(date);

  const weekday = d.toLocaleDateString("es-MX", {
    weekday: "long",
    timeZone: TIMEZONE_CDMX,
  });

  const day = d.toLocaleDateString("es-MX", {
    day: "numeric",
    timeZone: TIMEZONE_CDMX,
  });

  const month = d.toLocaleDateString("es-MX", {
    month: "long",
    timeZone: TIMEZONE_CDMX,
  });

  return `${weekday} ${day} ${month}`;
};

export const formatSessionDateShort = (date: Date | string | null) => {
  if (!date) return "—";

  const d = new Date(date);

  const weekday = d.toLocaleDateString("es-MX", {
    weekday: "short",
    timeZone: TIMEZONE_CDMX,
  });

  const day = d.toLocaleDateString("es-MX", {
    day: "numeric",
    timeZone: TIMEZONE_CDMX,
  });

  const month = d.toLocaleDateString("es-MX", {
    month: "short",
    timeZone: TIMEZONE_CDMX,
  });

  return `${weekday} ${day} ${month}`;
};

// Display helper for dates that should be treated as absolute Dates (UTC Midnight)
// Used for Packages and Payments where precision is strictly YYYY-MM-DD
export const formatUTCDate = (date: Date | string | null) => {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
};

/**
 * Aliases for clarity in domain usage
 */
export const formatPaymentDate = formatUTCDate;
export const formatPackageDate = formatUTCDate;

/**
 * Formats a month based on the current date or a specific date in CDMX.
 * Useful for titles like "Ganancias de [Mes]"
 */
export const formatCurrentMonth = () => {
  return new Date().toLocaleDateString("es-MX", {
    month: "long",
    timeZone: TIMEZONE_CDMX,
  });
};

/**
 * Formats a Chart Label Date (YYYY-MM-DD) to a short format (dd MMM)
 * Treats the string as a Local Date to avoid Timezone shifts.
 */
export const formatChartDate = (dateString: string) => {
  const [y, m, d] = dateString.split("-").map(Number);
  if (!y || !m || !d) return dateString;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("es-MX", {
    month: "short",
    day: "numeric",
  });
};

/**
 * Formats a Chart Label Date (YYYY-MM-DD) to just the Month (MMM)
 * Treats the string as a Local Date.
 */
export const formatChartMonth = (dateString: string) => {
  const [y, m, d] = dateString.split("-").map(Number);
  if (!y || !m || !d) return dateString;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("es-MX", { month: "short" });
};

/**
 * Formats a Chart Label Date (YYYY-MM-DD) to a Date Range "dd-dd MMM" or "dd MMM - dd MMM".
 * Solves ambiguity for weeks spanning across months.
 * Input is assumed to be the Start Date (Monday) of the week.
 */
export const formatChartWeek = (dateString: string) => {
  const [y, m, d] = dateString.split("-").map(Number);
  if (!y || !m || !d) return dateString;

  // Start date (Mon). Use noon to avoid timezone shift issues.
  const start = new Date(y, m - 1, d, 12, 0, 0);

  // End date (Sun) = Start + 6 days
  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  const startMonth = start.toLocaleDateString("es-MX", { month: "short" });
  const endMonth = end.toLocaleDateString("es-MX", { month: "short" });

  // Remove trailing dots if any (some browsers might add 'ene.') and capitalize
  const cleanMonth = (mon: string) => {
    const c = mon.replace(".", "");
    return c.charAt(0).toUpperCase() + c.slice(1);
  };

  const sM = cleanMonth(startMonth);
  const eM = cleanMonth(endMonth);

  const startDay = start.getDate();
  const endDay = end.getDate();

  if (sM === eM) {
    return `${startDay} - ${endDay} ${sM}`;
  }
  return `${startDay} ${sM} - ${endDay} ${eM}`;
};

/**
 * Formats a Chart Label Date (YYYY-MM-DD) to a Quincena Range.
 * Input is usually YYYY-MM-01 or YYYY-MM-16.
 */
export const formatChartQuincena = (dateString: string) => {
  const [y, m, d] = dateString.split("-").map(Number);
  if (!y || !m || !d) return dateString;

  const date = new Date(y, m - 1, d, 12, 0, 0);
  const monthName = date
    .toLocaleDateString("es-MX", { month: "short" })
    .replace(".", "");
  const month = monthName.charAt(0).toUpperCase() + monthName.slice(1);

  if (d <= 15) {
    return `01-15 ${month}`;
  } else {
    const lastDay = new Date(y, m, 0).getDate();
    return `16-${lastDay} ${month}`;
  }
};
