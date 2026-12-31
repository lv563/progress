/** Local calendar date as yyyy-MM-dd. `toISOString()` gives the UTC day, which is already "tomorrow" in the evening. */
export const localDate = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// yyyy-MM-dd, or the same day once passed through toISOString() (exactly midnight UTC)
const DATE_ONLY = /^(\d{4}-\d{2}-\d{2})(T00:00:00(\.000)?Z)?$/

/** Read a saved date. A bare day means that local day, not the evening before. */
export const parseDay = (value: string): Date => {
  const day = DATE_ONLY.exec(value)?.[1]
  return new Date(day ? `${day}T12:00:00` : value)
}

/** Local day (yyyy-MM-dd) of a saved date or timestamp. */
export const dayOf = (value: string): string => DATE_ONLY.exec(value)?.[1] ?? localDate(new Date(value))
