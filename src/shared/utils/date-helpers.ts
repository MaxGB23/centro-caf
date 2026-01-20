/**
 * Returns the current date in YYYY-MM-DD format based on LOCAL time.
 * Use this for <input type="date"> default values.
 * Avoids new Date().toISOString() which creates timezone issues (off-by-one).
 */
export const getLocalDateInputValue = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Parses a YYYY-MM-DD string to a Date object at UTC Midnight.
 * Use for "Date Only" fields (Packages, Payments) where exact date matters
 * and we display using formatUTCDate (UTC timezone).
 */
export const parseDateOnly = (dateString: string) => {
  // Appending T00:00:00Z makes it explicit UTC
  // Handling empty strings or invalid formats should be done by schema/caller
  return new Date(`${dateString}T00:00:00Z`)
}

/**
 * Parses a YYYY-MM-DD string as a LOCAL midnight Date.
 * Use for "Events" (Sessions) where we want the date to represent 
 * the local day start, preserving the user's timezone offset when saved.
 */
export const parseLocalDay = (dateString: string) => {
  const [y, m, d] = dateString.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * Formats a Date object to YYYY-MM-DD string using LOCAL time.
 * Use this when populating <input type="date"> from an existing Date object.
 */
export const formatToLocalInputDate = (date: Date | string) => {
  const d = typeof date === 'string' ? new Date(date) : date
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Formats a Date object to YYYY-MM-DD string using UTC time.
 * Use this when editing "Date Only" fields (Packages, Payments) 
 * where the DB value represents UTC Midnight.
 */
export const formatToUTCInputDate = (date: Date | string) => {
  const d = typeof date === 'string' ? new Date(date) : date
  const year = d.getUTCFullYear()
  const month = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Returns the start and end Date objects for "Today" in CDMX (UTC-6).
 * Used for server-side filtering of "Today's" events.
 * Acámbaro, Guanajuato is permanently UTC-6.
 */
export const getCDMXDailyRange = () => {
  const now = new Date()
  // Get CDMX date parts
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  })

  const parts = formatter.format(now).split('/')
  const month = parseInt(parts[0])
  const day = parseInt(parts[1])
  const year = parseInt(parts[2])

  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`

  // Construct range using fixed offset -06:00
  const start = new Date(`${isoDate}T00:00:00-06:00`)
  const end = new Date(`${isoDate}T23:59:59.999-06:00`)

  return { start, end }
}

/**
 * Calculates start and end dates for metrics based on CDMX Timezone logic.
 * 
 * Logic:
 * 1. Determines "Current Month" by checking what month it is in CDMX right now.
 * 2. Returns start/end Dates compatible with DB "Date-Only" fields (UTC Midnight).
 * 
 * Example:
 * CDMX Time: Jan 31st 22:00 -> Month is January.
 * Range: Jan 1st 00:00 UTC -> Jan 31st 23:59:59 UTC
 */
export const getCDMXMonthRange = () => {
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  })

  // Get current CDMX parts
  const parts = formatter.format(now).split('/')
  const month = parseInt(parts[0]) // 1-12
  const year = parseInt(parts[2])

  // Construct UTC range for the entire month
  // Note: Month in Date constructor is 0-indexed
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0))
  // End of month: Day 0 of next month gives last day of current
  const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))

  return { start, end }
}

/**
 * Similar to above, but returns the range for the last 3 months (inclusive of current).
 * Example: If CDMX is in January, returns start of November -> end of January.
 */
export const getCDMXLast3MonthsRange = () => {
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  })

  const parts = formatter.format(now).split('/')
  const currentMonth = parseInt(parts[0]) // 1-12
  const currentYear = parseInt(parts[2])

  // Go back 2 months from current (total 3)
  // Logic: If current is Jan (1), 2 months back is Nov (11) of prev year.
  // Date.UTC handles negative months automatically
  // (month - 1) - 2 => month - 3

  const start = new Date(Date.UTC(currentYear, currentMonth - 3, 1, 0, 0, 0))
  const end = new Date(Date.UTC(currentYear, currentMonth, 0, 23, 59, 59, 999))

  return { start, end }
}


/**
 * Calculates the ISO week number (1-53).
 * Week 1 is the week with the first Thursday of the year.
 */
export const getISOWeek = (date: Date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

/**
 * Creates a UTC end-of-day timestamp from a given local start date.
 * Useful for filtering pure UTC fields (payments) where we want to exclude
 * "tomorrow's" UTC hours that might be part of the local current day.
 */
export const getUTCEndOfDayFromLocalStart = (localStartDate: Date) => {
  const utcEndOfDay = new Date(localStartDate)
  utcEndOfDay.setUTCHours(23, 59, 59, 999)
  return utcEndOfDay
}


/**
 * Returns the current day of the month (1-31) in CDMX timezone.
 * Use for simple daily logic (like quotes) that should sync with local users.
 */
export const getCDMXCurrentDay = () => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    day: 'numeric'
  })
  return parseInt(formatter.format(new Date()))
}
