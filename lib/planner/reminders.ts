import { formatTime, parseISODate, timeToMinutes } from './date'
import type { PlannerEvent } from './types'

/** Reminders of all-day events count from this time of day. */
const ALL_DAY_ALERT = '09:00'

export const TIMED_REMINDERS = [
  { value: 'none', label: 'No reminder' },
  { value: '0', label: 'At start time' },
  { value: '5', label: '5 minutes before' },
  { value: '15', label: '15 minutes before' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
  { value: '1440', label: '1 day before' },
]
export const ALL_DAY_REMINDERS = [
  { value: 'none', label: 'No reminder' },
  { value: '0', label: 'On the day, 9 AM' },
  { value: '1440', label: '1 day before, 9 AM' },
  { value: '10080', label: '1 week before, 9 AM' },
]

export const eventTime = (event: PlannerEvent) => event.allDay ? 'All day' : formatTime(event.start)

/** Built from local date parts, so it stays right when the clocks change. */
function timestamp(date: string, time: string, minutesBefore = 0) {
  const day = parseISODate(date)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, timeToMinutes(time) - minutesBefore).getTime()
}

export const alertTime = (event: PlannerEvent) =>
  timestamp(event.date, event.allDay ? ALL_DAY_ALERT : event.start, event.reminderMinutes ?? 0)

/** Reminders that became due after `from`, up to `now`, for events that have not ended. */
export function dueReminders(events: PlannerEvent[], from: number, now: number) {
  return events.filter((event) => {
    if (event.reminderMinutes === null) return false
    const alert = alertTime(event)
    return alert > from && alert <= now && timestamp(event.date, event.end) > now
  })
}

/** The next reminders, soonest first. */
export function nextReminders(events: PlannerEvent[], now: number, count: number) {
  return events.filter((event) => event.reminderMinutes !== null)
    .map((event) => ({ event, at: alertTime(event) }))
    .filter(({ at }) => at > now)
    .sort((a, b) => a.at - b.at)
    .slice(0, count)
}

export function describeLead({ allDay, reminderMinutes }: PlannerEvent) {
  const minutes = reminderMinutes ?? 0
  const unit = (value: number, name: string) => `${value} ${name}${value === 1 ? '' : 's'} before`
  const lead = minutes === 0 ? (allDay ? 'on the day' : 'at start time')
    : minutes >= 1440 ? unit(minutes / 1440, 'day')
      : minutes >= 60 ? unit(minutes / 60, 'hour') : `${minutes} min before`
  return allDay ? `${lead}, 9 AM` : lead
}
