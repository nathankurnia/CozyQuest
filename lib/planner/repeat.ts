import { addDays, formatDate, parseISODate, toISODate } from './date'
import type { PlannerEvent, PlannerTask, Repeat } from './types'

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
  if (repeat.every === 'week') {
    for (const day = begin; ; day.setDate(day.getDate() + 1)) {
      const date = toISODate(day)
      if (date > last) return dates
      if (repeat.weekdays?.includes(day.getDay() || 7) && !repeat.skip?.includes(date)) dates.push(date)
    }
  }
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

/** Whether both fall on the same dates, apart from their end and deleted dates. */
export const sameRhythm = (a: Repeat, b: Repeat) => a.every === b.every && (a.every === 'week'
  ? String(a.weekdays) === String(b.weekdays)
  : a.day === b.day && (a.every === 'month' || a.month === b.month))

/** The next due date after this one. Dates missed in the meantime are skipped. */
export function nextTaskDate(repeat: Repeat, dueDate: string, today: string): string | undefined {
  const from = dueDate < today ? today : addDays(dueDate, 1)
  return repeatDates(repeat, from, from, `${Number(from.slice(0, 4)) + 1}-12-31`)[0]
}

/** Checks or unchecks a task. A repeating one adds its next date, and takes it back when unchecked. */
export function toggleTask(tasks: PlannerTask[], id: string, today: string, newId: string): PlannerTask[] {
  const task = tasks.find((t) => t.id === id)
  if (!task) return tasks
  const replace = (next: PlannerTask) => tasks.map((t) => (t.id === id ? next : t))
  if (task.completed) {
    return replace({ ...task, completed: false, nextId: undefined }).filter((t) => t.id !== task.nextId || t.completed)
  }
  const dueDate = task.repeat && nextTaskDate(task.repeat, task.dueDate, today)
  return dueDate
    ? [...replace({ ...task, completed: true, nextId: newId }), { ...task, id: newId, dueDate }]
    : replace({ ...task, completed: true })
}

/** January 1, 2024 was a Monday. */
export const weekdayName = (day: number, weekday: 'short' | 'long' = 'short') => formatDate(`2024-01-0${day}`, { weekday })

export const describeRepeat = (repeat: Repeat) => repeat.every === 'week'
  ? repeat.weekdays?.length === 7 ? 'Every day' : `Every week on ${(repeat.weekdays ?? []).map((day) => weekdayName(day)).join(', ')}`
  : repeat.every === 'month' ? `Every month on day ${repeat.day}`
  : `Every year on ${formatDate(`2024-${String(repeat.month).padStart(2, '0')}-${String(repeat.day).padStart(2, '0')}`, { month: 'long', day: 'numeric' })}`
