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
// Used for Packages and Payments
export const formatUTCDate = (date: Date | string | null) => {
  if (!date) return "—"
  return new Date(date).toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  })
}
