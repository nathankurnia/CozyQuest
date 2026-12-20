'use client'

import { useState } from 'react'
import { Bell, BellRing } from 'lucide-react'
import { CategoryChip } from '@/components/planner/category-chip'
import { EmptyState } from '@/components/planner/empty-state'
import { AddEventButton } from '@/components/planner/event-form-dialog'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatRelativeDay, formatTime, timeToMinutes } from '@/lib/planner/date'
import { nextRepeatOnly } from '@/lib/planner/repeat'
import type { PlannerEvent } from '@/lib/planner/types'

function describeLead(minutes: number) {
  const unit = (value: number, name: string) => `${value} ${name}${value === 1 ? '' : 's'} before`
  if (minutes >= 1440) return unit(minutes / 1440, 'day')
  if (minutes >= 60) return unit(minutes / 60, 'hour')
  return `${minutes} min before`
}

export function ReminderList() {
  const { isLoading, today, events } = usePlanner()
  const [nowMinutes] = useState(() => {
    const now = new Date()
    return now.getHours() * 60 + now.getMinutes()
  })
  const upcoming = nextRepeatOnly(events
    .filter((e) => e.reminderMinutes !== null && (e.date > today || (e.date === today && timeToMinutes(e.start) > nowMinutes)))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)), today)

  if (isLoading) return <Skeleton className="h-72 rounded-3xl" />

  if (upcoming.length === 0) {
    return (
      <EmptyState
        title="No upcoming reminders"
        description="Add a reminder when creating an event and it will appear here."
        action={<AddEventButton variant="outline" />}
      />
    )
  }

  const days = new Map<string, PlannerEvent[]>()
  for (const event of upcoming) days.set(event.date, [...(days.get(event.date) ?? []), event])

  return (
    <PlannerCard title="Upcoming reminders" icon={Bell} description={`${upcoming.length} scheduled`}>
      <div className="flex flex-col gap-5">
        {[...days].map(([date, items]) => {
          const relative = formatRelativeDay(date, today)
          const full = formatDate(date, { weekday: 'long', month: 'short', day: 'numeric' })
          return (
            <section key={date} aria-labelledby={`reminders-${date}`}>
              <h3 id={`reminders-${date}`} className="mb-2 flex items-baseline gap-2 font-display text-base font-semibold">
                {full.endsWith(relative) ? formatDate(date, { weekday: 'long' }) : relative}
                <span className="font-sans text-sm font-semibold text-muted-foreground">
                  {full.endsWith(relative) ? relative : full}
                </span>
              </h3>
              <ul className="grid gap-2 xl:grid-cols-2">
                {items.map((event) => (
                  <li key={event.id} className="flex min-w-0 items-center gap-3 rounded-2xl bg-background/70 p-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/50 text-accent-foreground">
                      <BellRing className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{event.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatTime(event.start)} · alert {describeLead(event.reminderMinutes as number)}
                      </p>
                    </div>
                    <CategoryChip categoryId={event.categoryId} className="hidden sm:inline-flex" />
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </PlannerCard>
  )
}
