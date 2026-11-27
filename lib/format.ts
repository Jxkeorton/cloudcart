const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
const gbpWhole = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 0,
})

/** £2, £40, £12.50: whole pounds drop the pence. */
export const formatPrice = (n: number) => (Number.isInteger(n) ? gbpWhole : gbp).format(n)

const dateTime = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/London',
})

/** "27 Nov 2026, 14:05" in UK time, whatever time zone the server runs in. */
export const formatDateTime = (date: Date) => dateTime.format(date)
