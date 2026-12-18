// Written out by hand instead of Intl.DateTimeFormat, because some browsers
// write September as "Sept" in English; this way every date looks the same.
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Turns an ISO date from the API into e.g. "8 Dec 2026" (in the reader's time zone). */
export function formatDate(isoDate: string): string {
  const date = new Date(isoDate)
  const day = date.getDate()
  const month = MONTH_NAMES[date.getMonth()]
  const year = date.getFullYear()
  return `${day} ${month} ${year}`
}
