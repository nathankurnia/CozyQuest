'use client'

import { useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { timeToMinutes } from '@/lib/planner/date'
import { firstRepeat } from '@/lib/planner/repeat'
import type { CategoryId, PlannerEvent } from '@/lib/planner/types'
import { cn } from '@/lib/utils'
import { CategoryField } from './category-field'
import { usePlanner } from './planner-provider'
import { RepeatFields, draftRepeat, readRepeat, repeatDay } from './repeat-fields'

const REMINDER_OPTIONS = [
  { value: 'none', label: 'No reminder' },
  { value: '5', label: '5 minutes before' },
  { value: '15', label: '15 minutes before' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
  { value: '1440', label: '1 day before' },
]

export function AddEventButton({
  defaultDate,
  variant = 'default',
  className,
  label = 'Add event',
}: {
  defaultDate?: string
  variant?: 'default' | 'outline' | 'secondary'
  className?: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant={variant} className={cn('rounded-xl font-bold', className)} onClick={() => setOpen(true)}>
        <CalendarPlus aria-hidden="true" />
        {label}
      </Button>
      <EventFormDialog open={open} onOpenChange={setOpen} defaultDate={defaultDate} />
    </>
  )
}

export function EventFormDialog({
  open,
  onOpenChange,
  defaultDate,
  event,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultDate?: string
  event?: PlannerEvent
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-card p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">{event ? 'Edit event' : 'New event'}</DialogTitle>
          <DialogDescription>{event?.repeat ? 'Changes apply to every date of this event.' : 'Add something to your schedule.'}</DialogDescription>
        </DialogHeader>
        {open && <EventForm defaultDate={defaultDate} event={event} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function EventForm({ defaultDate, event: shown, onDone }: { defaultDate?: string; event?: PlannerEvent; onDone: () => void }) {
  const { categories, selectedDate, addEvent, updateEvent, savedEvent } = usePlanner()
  // Opening one date of a repeating event edits the whole series.
  const [event] = useState(() => shown && savedEvent(shown))
  const [title, setTitle] = useState(event?.title ?? '')
  const [date, setDate] = useState(event?.date ?? defaultDate ?? selectedDate)
  const [start, setStart] = useState(event?.start ?? '09:00')
  const [end, setEnd] = useState(event?.end ?? '10:00')
  const [categoryId, setCategoryId] = useState<CategoryId>(event?.categoryId ?? categories[0].id)
  const [location, setLocation] = useState(event?.location ?? '')
  const [notes, setNotes] = useState(event?.notes ?? '')
  const [reminder, setReminder] = useState(event?.reminderMinutes == null ? 'none' : String(event.reminderMinutes))
  const [draft, setDraft] = useState(() => draftRepeat(date, event?.repeat))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = 'Give your event a name.'
    if (!date) next.date = 'Pick a date.'
    if (start && end && timeToMinutes(end) <= timeToMinutes(start)) next.end = 'End time must be after the start time.'
    const { repeat, error, untilError } = readRepeat(draft, date)
    if (error) next.repeat = error
    if (untilError) next.until = untilError
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSaving(true)
    // Deleted dates stay deleted unless the rhythm itself changes.
    const old = event?.repeat
    const sameDates = repeat && old && old.every === repeat.every && old.day === repeat.day && (repeat.every === 'month' || old.month === repeat.month)
    const payload = {
      title: title.trim(),
      date: repeat ? firstRepeat(repeat, date) : date,
      repeat: repeat && { ...repeat, skip: sameDates ? old.skip : undefined },
      start,
      end,
      categoryId,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      reminderMinutes: reminder === 'none' ? null : Number(reminder),
    }
    if (event) await updateEvent({ ...event, ...payload })
    else await addEvent(payload)
    setSaving(false)
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldBlock id="event-title" label="Title" error={errors.title}>
        <Input
          id="event-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Biology lecture"
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? 'event-title-error' : undefined}
          autoFocus
          className="h-10 rounded-xl bg-background"
        />
      </FieldBlock>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FieldBlock id="event-date" label={draft.every === 'none' ? 'Date' : 'From'} error={errors.date}>
          <Input
            id="event-date"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value)
              if (e.target.value) setDraft({ ...draft, ...repeatDay(e.target.value) })
            }}
            aria-invalid={!!errors.date}
            className="h-10 rounded-xl bg-background"
          />
        </FieldBlock>
        <FieldBlock id="event-start" label="Starts">
          <Input
            id="event-start"
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="h-10 rounded-xl bg-background"
          />
        </FieldBlock>
        <FieldBlock id="event-end" label="Ends" error={errors.end}>
          <Input
            id="event-end"
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            aria-invalid={!!errors.end}
            aria-describedby={errors.end ? 'event-end-error' : undefined}
            className="h-10 rounded-xl bg-background"
          />
        </FieldBlock>
      </div>

      <RepeatFields draft={draft} date={date} error={errors.repeat} untilError={errors.until} onChange={(next) => {
        setDraft(next)
        setErrors(({ repeat: _, until: __, ...rest }) => rest)
      }} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CategoryField id="event-category" value={categoryId} onChange={setCategoryId} />
        <FieldBlock id="event-reminder" label="Reminder">
          <Select items={REMINDER_OPTIONS} value={reminder} onValueChange={(v) => v && setReminder(v as string)}>
            <SelectTrigger id="event-reminder" className="w-full rounded-xl bg-background data-[size=default]:h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REMINDER_OPTIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldBlock>
      </div>

      <FieldBlock id="event-location" label="Location" hint="Optional">
        <Input
          id="event-location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Room, address, or link"
          className="h-10 rounded-xl bg-background"
        />
      </FieldBlock>

      <FieldBlock id="event-notes" label="Notes" hint="Optional">
        <Textarea
          id="event-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="rounded-xl bg-background"
        />
      </FieldBlock>

      <DialogFooter className="-mx-6 -mb-6 mt-2 rounded-b-3xl bg-muted/60 px-6">
        <Button type="button" variant="outline" className="rounded-xl" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" className="rounded-xl font-bold" disabled={saving}>
          {saving ? 'Saving…' : event ? 'Update event' : 'Save event'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function FieldBlock({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="font-bold">
        {label}
        {hint && <span className="font-normal text-muted-foreground">· {hint}</span>}
      </Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
