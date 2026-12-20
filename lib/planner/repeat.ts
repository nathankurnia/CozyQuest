import { formatDate, parseISODate } from './date'
import type { PlannerEvent, Repeat } from './types'

/** The calendar keeps every year from here on, up to two years ahead. */
export const FIRST_YEAR = 2025
export const YEARS_AHEAD = 2

export const daysInMonth = (year: number, month: number) => new Date(year, month, 0).getDate()

/** Short months use their last day, so the 31st still happens in February. */
function dateOn(year: number, month: number, day: number) {
  const date = Math.min(day, daysInMonth(year, month))
  return `${year}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`
}

/** Dates between `from` and `to` (inclusive) on which a repeating event happens. */
export function repeatDates(repeat: Repeat, start: string, from: string, to: string): string[] {
  const first = start > from ? start : from
  const last = repeat.until && repeat.until < to ? repeat.until : to
  const dates: string[] = []
  const begin = parseISODate(first)
  for (let year = begin.getFullYear(); year <= Number(last.slice(0, 4)); year++) {
    const months = repeat.every === 'year' ? [repeat.month] : Array.from({ length: 12 }, (_, i) => i + 1)
    for (const month of months) {
      const date = dateOn(year, month, repeat.day)
      if (date >= first && date <= last && !repeat.skip?.includes(date)) dates.push(date)
    }
  }
  return dates
}

/** The first date on or after `start` that fits, ignoring any end. */
export const firstRepeat = (repeat: Repeat, start: string) =>
  repeatDates({ ...repeat, until: undefined, skip: undefined }, start, start, `${Number(start.slice(0, 4)) + 1}-12-31`)[0]

/** Replaces each repeating event with one entry per date. */
export function expandEvents(events: PlannerEvent[], from: string, to: string): PlannerEvent[] {
  return events.flatMap((event) => event.repeat
    ? repeatDates(event.repeat, event.date, from, to).map((date) => ({ ...event, id: `${event.id}@${date}`, seriesId: event.id, date }))
    : [event])
}

/** For lists of what is ahead: keeps only the next date of each repeating event. Expects date order. */
export function nextRepeatOnly(events: PlannerEvent[], today: string): PlannerEvent[] {
  const seen = new Set<string>()
  return events.filter(({ seriesId, date }) => {
    if (!seriesId || date < today) return true
    if (seen.has(seriesId)) return false
    seen.add(seriesId)
    return true
  })
}

export const describeRepeat = (repeat: Repeat) => repeat.every === 'month'
  ? `Every month on day ${repeat.day}`
  : `Every year on ${formatDate(`2024-${String(repeat.month).padStart(2, '0')}-${String(repeat.day).padStart(2, '0')}`, { month: 'long', day: 'numeric' })}`
