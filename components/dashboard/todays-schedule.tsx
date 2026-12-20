'use client'

import { CalendarClock } from 'lucide-react'
import { EmptyState } from '@/components/planner/empty-state'
import { EventTimeline } from '@/components/planner/event-timeline'
import { AddEventButton } from '@/components/planner/event-form-dialog'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/planner/date'

export function TodaysSchedule({ className }: { className?: string }) {
  const { isLoading, today, selectedDate, events } = usePlanner()
  const isToday = selectedDate === today
  const dayEvents = events.filter((e) => e.date === selectedDate)

  return (
    <PlannerCard
      title={isToday ? "Today's Schedule" : formatDate(selectedDate, { weekday: 'long' })}
      icon={CalendarClock}
      headingId="todays-schedule"
      description={
        isLoading
          ? 'Loading your day…'
          : `${formatDate(selectedDate, { month: 'long', day: 'numeric' })} · ${dayEvents.length} ${
              dayEvents.length === 1 ? 'event' : 'events'
            }`
      }
      className={className}
      action={<AddEventButton defaultDate={selectedDate} variant="outline" label="Add" className="h-8" />}
    >
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="h-10 w-16 rounded-lg" />
              <Skeleton className="h-20 flex-1 rounded-2xl" />
            </div>
          ))}
        </div>
      ) : dayEvents.length === 0 ? (
        <EmptyState
          title="A wide open day"
          description="Nothing scheduled yet. Enjoy the quiet, or add something to look forward to."
          action={<AddEventButton defaultDate={selectedDate} variant="outline" />}
        />
      ) : (
        <EventTimeline events={dayEvents} isToday={isToday} />
      )}
    </PlannerCard>
  )
}
