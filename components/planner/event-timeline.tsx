'use client'

import { Bell, MapPin, Repeat, Timer } from 'lucide-react'
import { useStartFocus } from '@/components/focus/focus-card'
import { Button } from '@/components/ui/button'
import { TONE_STYLES } from '@/lib/planner/categories'
import { formatDuration, formatTime, timeToMinutes } from '@/lib/planner/date'
import { describeLead } from '@/lib/planner/reminders'
import { describeRepeat } from '@/lib/planner/repeat'
import type { PlannerEvent } from '@/lib/planner/types'
import { cn } from '@/lib/utils'
import { CategoryChip } from './category-chip'
import { DeleteEventButton } from './delete-event-button'
import { EditEventButton } from './edit-event-button'
import { usePlanner } from './planner-provider'
import { useNow } from './use-now'

export function EventTimeline({ events, isToday }: { events: PlannerEvent[]; isToday: boolean }) {
  const { minutes: nowMinutes } = useNow()

  return (
    <ol className="flex flex-col gap-3">
      {events.map((event) => {
        const start = timeToMinutes(event.start)
        const end = timeToMinutes(event.end)
        const status = !isToday || event.allDay ? 'upcoming' : nowMinutes >= end ? 'past' : nowMinutes >= start ? 'now' : 'upcoming'
        return <EventRow key={event.id} event={event} status={status} canFocus={isToday && status !== 'past'} />
      })}
    </ol>
  )
}

function EventRow({ event, status, canFocus }: { event: PlannerEvent; status: 'past' | 'now' | 'upcoming'; canFocus: boolean }) {
  const startFocus = useStartFocus()
  const { getCategory } = usePlanner()
  const tone = TONE_STYLES[getCategory(event.categoryId).tone]
  const duration = timeToMinutes(event.end) - timeToMinutes(event.start)

  return (
    <li className={cn('group flex gap-3 sm:gap-4', status === 'past' && 'event-past')}>
      {/* On phones the card shows the time itself, so it gets the full width. */}
      <div className="hidden w-20 shrink-0 pt-3 text-right sm:block">
        <p className="text-sm font-extrabold tabular-nums text-foreground">{event.allDay ? 'All day' : formatTime(event.start)}</p>
        {!event.allDay && <p className="text-xs font-semibold text-muted-foreground">{formatDuration(duration)}</p>}
      </div>
      <div
        className={cn(
          'relative flex min-w-0 flex-1 items-start gap-3 rounded-2xl border-l-4 bg-background/70 px-4 py-3',
          tone.bar,
          status === 'now' && 'bg-accent/35 ring-1 ring-accent',
        )}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold leading-snug text-pretty">{event.title}</h3>
            {status === 'now' && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
                Now
              </span>
            )}
            {status === 'past' && <span className="text-xs font-semibold text-muted-foreground">Ended</span>}
          </div>
          <p className={cn('mt-0.5 text-sm text-muted-foreground tabular-nums', event.allDay && 'sm:hidden')}>
            {event.allDay ? 'All day' : <>
              <span className="whitespace-nowrap">{formatTime(event.start)} – {formatTime(event.end)}</span>
              <span className="whitespace-nowrap sm:hidden"> · {formatDuration(duration)}</span>
            </>}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <CategoryChip categoryId={event.categoryId} />
            {event.repeat && (
              <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Repeat className="size-3.5" aria-hidden="true" />
                {describeRepeat(event.repeat)}
              </span>
            )}
            {event.location && (
              <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <MapPin className="size-3.5" aria-hidden="true" />
                {event.location}
              </span>
            )}
            {event.reminderMinutes !== null && (
              <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Bell className="size-3.5" aria-hidden="true" />
                <span className="sr-only">Reminder</span>
                {describeLead(event)}
              </span>
            )}
          </div>
        </div>
        {canFocus && (
          <Button variant="ghost" size="icon-sm" className="rounded-lg text-muted-foreground" title="Start focus with music"
            onClick={() => startFocus(event.title, event.categoryId)} aria-label={`Start focus: ${event.title}`}>
            <Timer aria-hidden="true" />
          </Button>
        )}
        <EditEventButton event={event} />
        <DeleteEventButton event={event} />
      </div>
    </li>
  )
}
