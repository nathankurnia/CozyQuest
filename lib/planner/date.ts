export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(iso: string, amount: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + amount)
  return toISODate(date)
}

export function differenceInDays(laterIso: string, earlierIso: string): number {
  const ms = parseISODate(laterIso).getTime() - parseISODate(earlierIso).getTime()
  return Math.round(ms / 86_400_000)
}

/** Weeks start on Monday. */
export function startOfWeek(iso: string): string {
  const date = parseISODate(iso)
  const offset = (date.getDay() + 6) % 7
  return addDays(iso, -offset)
}

export function getWeekDays(iso: string): string[] {
  const start = startOfWeek(iso)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/** Returns a 6x7 grid of dates covering the month of `iso`. */
export function getMonthGrid(iso: string): string[] {
  const date = parseISODate(iso)
  const first = toISODate(new Date(date.getFullYear(), date.getMonth(), 1))
  const gridStart = startOfWeek(first)
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
}

export function isSameMonth(a: string, b: string) {
  return a.slice(0, 7) === b.slice(0, 7)
}

export function addMonths(iso: string, amount: number): string {
  const date = parseISODate(iso)
  return toISODate(new Date(date.getFullYear(), date.getMonth() + amount, 1))
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number)
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')} ${period}`
}

export function formatDate(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-US', options).format(parseISODate(iso))
}

export function formatRelativeDay(iso: string, today: string): string {
  const diff = differenceInDays(iso, today)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  if (diff < 0) return `${Math.abs(diff)} days ago`
  if (diff < 7) return `In ${diff} days`
  return formatDate(iso, { month: 'short', day: 'numeric' })
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}
