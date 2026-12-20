'use client'

import { Input } from '@/components/ui/input'
import { formatDate, parseISODate } from '@/lib/planner/date'
import { daysInMonth, describeRepeat, firstRepeat, weekdayName } from '@/lib/planner/repeat'
import type { Repeat } from '@/lib/planner/types'
import { FieldBlock } from './event-form-dialog'

export type RepeatDraft = { every: 'none' | Repeat['every']; day: string; month: string; weekdays: number[]; until: string }

const SELECT = 'h-10 w-full min-w-0 rounded-xl border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50'
const FIELD = 'h-10 rounded-xl bg-background'
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1))

/** The fields that follow the date. Several chosen weekdays are kept. */
export const repeatDay = (date: string, weekdays: number[] = []) => ({
  day: String(Number(date.slice(8, 10)) || 1),
  month: String(Number(date.slice(5, 7)) || 1),
  weekdays: weekdays.length > 1 ? weekdays : [date ? parseISODate(date).getDay() || 7 : 1],
})

export const draftRepeat = (date: string, repeat?: Repeat): RepeatDraft => ({
  ...repeatDay(date),
  ...(repeat && { day: String(repeat.day), month: String(repeat.month), ...(repeat.weekdays && { weekdays: repeat.weekdays }) }),
  every: repeat?.every ?? 'none',
  until: repeat?.until ?? '',
})

/** Reads the draft, or returns an error to show. 2024 is a leap year, so February 29 is allowed. */
export function readRepeat({ every, day, month, weekdays, until }: RepeatDraft, date: string): { repeat?: Repeat; error?: string; untilError?: string } {
  if (every === 'none') return {}
  if (every === 'week' && !weekdays.length) return { error: 'Pick at least one day.' }
  const last = every === 'year' ? daysInMonth(2024, Number(month)) : 31
  const number = Number(day)
  if (every !== 'week' && (!Number.isInteger(number) || number < 1 || number > last)) return { error: `Pick a day from 1 to ${last}.` }
  const repeat: Repeat = { every, day: number, month: Number(month), ...(every === 'week' && { weekdays }), until: until || undefined }
  if (until && date && until < firstRepeat(repeat, date)) return { untilError: 'This ends before the first date.' }
  return { repeat }
}

export function RepeatFields({ id, draft, date, error, untilError, onChange }: {
  id: string
  draft: RepeatDraft
  date: string
  error?: string
  untilError?: string
  onChange: (draft: RepeatDraft) => void
}) {
  const set = (patch: Partial<RepeatDraft>) => onChange({ ...draft, ...patch })
  const { repeat } = readRepeat({ ...draft, until: '' }, date)
  const shortened = repeat && (repeat.every === 'month' ? repeat.day > 28 : repeat.every === 'year' && repeat.month === 2 && repeat.day === 29)

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FieldBlock id={`${id}-repeat`} label="Repeat">
          <select id={`${id}-repeat`} className={SELECT} value={draft.every}
            onChange={(event) => set({ every: event.target.value as RepeatDraft['every'] })}>
            <option value="none">Does not repeat</option>
            <option value="week">Every week</option>
            <option value="month">Every month</option>
            <option value="year">Every year</option>
          </select>
        </FieldBlock>
        {draft.every === 'week' && (
          <div role="group" aria-label="Weekdays" className="flex flex-col gap-1.5">
            <span className="text-sm leading-none font-bold" aria-hidden="true">On</span>
            <div className="flex flex-wrap gap-1">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <button key={day} type="button" aria-label={weekdayName(day, 'long')} aria-pressed={draft.weekdays.includes(day)}
                  onClick={() => set({ weekdays: draft.weekdays.includes(day) ? draft.weekdays.filter((d) => d !== day) : [...draft.weekdays, day].sort() })}
                  className="h-10 min-w-0 flex-1 basis-7 rounded-lg border border-input bg-background text-xs font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                  {weekdayName(day).slice(0, 2)}
                </button>
              ))}
            </div>
            {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
          </div>
        )}
        {(draft.every === 'month' || draft.every === 'year') && (
          <FieldBlock id={`${id}-repeat-day`} label={draft.every === 'month' ? 'Day of the month' : 'On'} error={error}>
            <div className="flex gap-1.5">
              {draft.every === 'year' && (
                <select aria-label="Month" className={SELECT} value={draft.month} onChange={(event) => set({ month: event.target.value })}>
                  {MONTHS.map((month) => (
                    <option key={month} value={month}>{formatDate(`2024-${month.padStart(2, '0')}-01`, { month: 'long' })}</option>
                  ))}
                </select>
              )}
              <Input id={`${id}-repeat-day`} aria-label={draft.every === 'year' ? 'Day' : undefined} type="number" inputMode="numeric" min={1} max={31} value={draft.day}
                onChange={(event) => set({ day: event.target.value })} aria-invalid={!!error} className={FIELD} />
            </div>
          </FieldBlock>
        )}
      </div>
      {draft.every !== 'none' && (
        <>
          <FieldBlock id={`${id}-until`} label="Repeat until" hint="Optional" error={untilError}>
            <Input id={`${id}-until`} type="date" value={draft.until} min={date} onChange={(event) => set({ until: event.target.value })}
              aria-invalid={!!untilError} className={FIELD} />
          </FieldBlock>
          {repeat && date && (
            <p role="status" className="rounded-xl bg-muted/60 px-3 py-2 text-sm">
              {describeRepeat(repeat)}, first on {formatDate(firstRepeat(repeat, date), { month: 'long', day: 'numeric', year: 'numeric' })}.
              {shortened && ' Shorter months use their last day.'}
            </p>
          )}
        </>
      )}
    </>
  )
}
