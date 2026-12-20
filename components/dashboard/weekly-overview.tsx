'use client'

import { ChartColumn } from 'lucide-react'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatDuration, getWeekDays, timeToMinutes } from '@/lib/planner/date'
import { cn } from '@/lib/utils'

export function WeeklyOverview({ className }: { className?: string }) {
  const { isLoading, today, selectedDate, events, tasks } = usePlanner()
  const days = getWeekDays(selectedDate)
  const weekEvents = events.filter((e) => e.date >= days[0] && e.date <= days[6])
  const weekTasks = tasks.filter((t) => t.dueDate >= days[0] && t.dueDate <= days[6])
  const completed = weekTasks.filter((t) => t.completed).length

  const minutesPerDay = days.map((day) =>
    weekEvents
      .filter((e) => e.date === day && !e.allDay)
      .reduce((sum, e) => sum + timeToMinutes(e.end) - timeToMinutes(e.start), 0),
  )
  const totalMinutes = minutesPerDay.reduce((a, b) => a + b, 0)
  const maxMinutes = Math.max(60, ...minutesPerDay)
  const busiestIndex = minutesPerDay.indexOf(Math.max(...minutesPerDay))

  const stats = [
    { label: 'Scheduled', value: formatDuration(totalMinutes) },
    { label: 'Events', value: String(weekEvents.length) },
    { label: 'Tasks done', value: `${completed}/${weekTasks.length}` },
  ]

  return (
    <PlannerCard
      title="Weekly Overview"
      icon={ChartColumn}
      description={
        isLoading || totalMinutes === 0
          ? 'How your week is shaping up'
          : `Busiest day: ${formatDate(days[busiestIndex], { weekday: 'long' })}`
      }
      className={className}
    >
      {isLoading ? (
        <Skeleton className="h-44 rounded-2xl" />
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-2">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl bg-background/70 px-3 py-2.5">
                <dt className="text-xs font-bold text-muted-foreground">{s.label}</dt>
                <dd className="text-xl font-extrabold tabular-nums text-foreground">{s.value}</dd>
              </div>
            ))}
          </dl>

          <figure className="mt-4">
            <figcaption className="sr-only">Hours scheduled per day this week</figcaption>
            <ul className="flex h-28 items-end gap-2">
              {days.map((day, i) => {
                const height = Math.max(6, (minutesPerDay[i] / maxMinutes) * 100)
                const isToday = day === today
                return (
                  <li key={day} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <span className="sr-only">
                      {formatDate(day, { weekday: 'long' })}: {formatDuration(minutesPerDay[i])}
                    </span>
                    <div
                      aria-hidden="true"
                      className={cn(
                        'w-full max-w-9 rounded-t-lg rounded-b-sm transition-[height] duration-500',
                        minutesPerDay[i] === 0 ? 'bg-muted' : isToday ? 'bg-cat-peach' : 'bg-cat-sage',
                      )}
                      style={{ height: `${height}%` }}
                    />
                    <span
                      aria-hidden="true"
                      className={cn('text-[11px] font-bold', isToday ? 'text-foreground' : 'text-muted-foreground')}
                    >
                      {formatDate(day, { weekday: 'narrow' })}
                    </span>
                  </li>
                )
              })}
            </ul>
          </figure>
        </>
      )}
    </PlannerCard>
  )
}
