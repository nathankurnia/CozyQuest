'use client'

import { CalendarDays, Leaf, Sprout } from 'lucide-react'
import { AddEventButton } from '@/components/planner/event-form-dialog'
import { usePlanner } from '@/components/planner/planner-provider'
import { AddTaskButton } from '@/components/planner/task-form-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/planner/date'

function seasonOf(isoDate: string) {
  const month = Number(isoDate.slice(5, 7))
  if (month >= 3 && month <= 5) return 'Spring'
  if (month >= 6 && month <= 8) return 'Summer'
  if (month >= 9 && month <= 11) return 'Autumn'
  return 'Winter'
}

export function DashboardHero() {
  const { isLoading, today, preferences, events, tasks } = usePlanner()

  const eventsToday = events.filter((e) => e.date === today).length
  const tasksLeft = tasks.filter((t) => t.dueDate === today && !t.completed).length
  return (
    <section
      aria-labelledby="greeting"
      className="relative isolate overflow-hidden rounded-2xl border border-[#e0d4b8] bg-[#f4ecd9] shadow-[0_6px_18px_-10px_rgba(60,70,40,0.3)]"
    >

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#f4ecd9] via-[#f4ecd9]/80 to-transparent md:via-[#f4ecd9]/45"
      />

      <div className="flex min-h-52 flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-7 lg:min-h-60">
        <div className="flex flex-col gap-4">
          <div>
            <h1
              id="greeting"
              className="flex items-center gap-2.5 font-display text-3xl font-semibold tracking-tight text-[#2c3a2c] text-balance sm:text-4xl"
            >
              <Leaf className="size-7 shrink-0 text-primary" aria-hidden="true" />
              Welcome back{preferences.name ? `, ${preferences.name}` : ''}!
            </h1>
            <p className="mt-2 max-w-md text-[15px] font-medium text-foreground/80 text-pretty">
              Here&rsquo;s an overview of your day.{' '}
              {!isLoading && (
                <span className="font-bold text-foreground">
                  {eventsToday} {eventsToday === 1 ? 'event' : 'events'} and {tasksLeft}{' '}
                  {tasksLeft === 1 ? 'task' : 'tasks'} on today&apos;s path.
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <AddEventButton defaultDate={today} className="h-10 px-4" />
            <AddTaskButton defaultDate={today} variant="secondary" className="h-10 px-4" />
          </div>
        </div>

        <div className="flex items-start gap-3 self-start">
          <div className="paper rounded-xl border border-[#e0d4b8] bg-card/95 px-3.5 py-2.5 text-sm shadow-sm">
            {isLoading ? (
              <Skeleton className="h-12 w-28 bg-primary/10" />
            ) : (
              <dl className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <dt className="sr-only">Date</dt>
                  <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
                  <dd className="font-semibold whitespace-nowrap">{formatDate(today, { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="sr-only">Season</dt>
                  <Sprout className="size-3.5 text-primary" aria-hidden="true" />
                  <dd className="text-muted-foreground">{seasonOf(today)}</dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
