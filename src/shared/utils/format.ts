export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount)
}

export const formatDate = (date: Date | string | null) => {
  if (!date) return "—"
  return new Date(date).toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

export const formatTime = (date: Date | string | null) => {
  if (!date) return "—"
  return new Date(date).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Display helper for dates that should be treated as absolute Dates (UTC Midnight)
// Used for Packages and Payments where precision is strictly YYYY-MM-DD
export const formatUTCDate = (date: Date | string | null) => {
  if (!date) return "—"
  return new Date(date).toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  })
}

/**
 * Formats a month based on the current date or a specific date.
 * Useful for titles like "Ganancias de [Mes]"
 */
export const formatCurrentMonth = () => {
  return new Date().toLocaleDateString('es-MX', { month: 'long' })
}

/**
 * Formats a Chart Label Date (YYYY-MM-DD) to a short format (dd MMM)
 * Treats the string as a Local Date to avoid Timezone shifts.
 */
export const formatChartDate = (dateString: string) => {
  const [y, m, d] = dateString.split('-').map(Number)
  if (!y || !m || !d) return dateString
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('es-MX', {
    month: 'short',
    day: 'numeric'
  })
}

/**
 * Formats a Chart Label Date (YYYY-MM-DD) to just the Month (MMM)
 * Treats the string as a Local Date.
 */
export const formatChartMonth = (dateString: string) => {
  const [y, m, d] = dateString.split('-').map(Number)
  if (!y || !m || !d) return dateString
  const date = new Date(y, m - 1, d)
  return date.toLocaleDateString('es-MX', { month: 'short' })
}
