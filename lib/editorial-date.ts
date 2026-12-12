// Use a fixed editorial calendar so readers and servers agree around midnight.
const editorialDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export function formatEditorialDate(value: string): string {
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? editorialDate.format(timestamp) : ''
}
