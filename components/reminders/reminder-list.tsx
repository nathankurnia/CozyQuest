'use client'

import { BellRing } from 'lucide-react'
import { CategoryChip } from '@/components/planner/category-chip'
import { EmptyState } from '@/components/planner/empty-state'
import { AddEventButton } from '@/components/planner/event-form-dialog'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRelativeDay, formatTime } from '@/lib/planner/date'

function describeLead(minutes: number) {
  if (minutes >= 1440) return `${minutes / 1440} day before`
  if (minutes >= 60) return `${minutes / 60} hour before`
  return `${minutes} min before`
}

export function ReminderList() {
  const { isLoading, today, events } = usePlanner()
  const upcoming = events
    .filter((e) => e.reminderMinutes !== null && e.date >= today)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))

  if (isLoading) return <Skeleton className="h-72 rounded-3xl" />

  if (upcoming.length === 0) {
    return (
      <EmptyState
        title="No reminders set"
        description="Add a reminder when creating an event and it will appear here."
        action={<AddEventButton variant="outline" />}
      />
    )
  }

  return (
    <PlannerCard title="Upcoming reminders" description={`${upcoming.length} scheduled`}>
      <ul className="flex flex-col gap-2">
        {upcoming.map((event) => (
          <li key={event.id} className="flex items-center gap-3 rounded-2xl bg-background/70 p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/50 text-accent-foreground">
              <BellRing className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{event.title}</p>
              <p className="text-sm text-muted-foreground">
                {formatRelativeDay(event.date, today)} at {formatTime(event.start)} · alert{' '}
                {describeLead(event.reminderMinutes as number)}
              </p>
            </div>
            <CategoryChip categoryId={event.categoryId} className="hidden sm:inline-flex" />
          </li>
        ))}
      </ul>
    </PlannerCard>
  )
}
