'use client'

import Link from 'next/link'
import { CalendarClock, CheckSquare, Flag } from 'lucide-react'
import { CategoryChip } from '@/components/planner/category-chip'
import { EmptyState } from '@/components/planner/empty-state'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Skeleton } from '@/components/ui/skeleton'
import { differenceInDays, formatDate, formatRelativeDay, formatTime } from '@/lib/planner/date'
import { nextRepeatOnly } from '@/lib/planner/repeat'
import type { CategoryId } from '@/lib/planner/types'
import { cn } from '@/lib/utils'

const MILESTONE_CATEGORIES: CategoryId[] = ['exam', 'deadline']

interface DeadlineItem {
  id: string
  title: string
  date: string
  time?: string
  categoryId: CategoryId
  kind: 'task' | 'event'
}

export function UpcomingDeadlines({ className }: { className?: string }) {
  const { isLoading, today, tasks, events } = usePlanner()

  const taskItems: DeadlineItem[] = tasks
    .filter((t) => !t.completed && t.dueDate > today)
    .map((t) => ({ id: t.id, title: t.title, date: t.dueDate, categoryId: t.categoryId, kind: 'task' }))
  const eventItems: DeadlineItem[] = nextRepeatOnly(events, today)
    .filter((e) => e.date >= today && MILESTONE_CATEGORIES.includes(e.categoryId))
    .map((e) => ({ id: e.id, title: e.title, date: e.date, time: e.allDay ? undefined : e.start, categoryId: e.categoryId, kind: 'event' }))

  const items = [...taskItems, ...eventItems]
    .sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')))
    .slice(0, 5)

  return (
    <PlannerCard
      title="Upcoming Deadlines"
      icon={Flag}
      description="Coming up on the trail"
      className={className}
      action={
        <Link href="/tasks" className="rounded-md text-sm font-bold text-primary underline-offset-4 hover:underline">
          View all
        </Link>
      }
    >
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState compact title="All clear ahead" description="No upcoming deadlines. Nice work!" />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const days = differenceInDays(item.date, today)
            const Icon = item.kind === 'task' ? CheckSquare : CalendarClock
            return (
              <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-background/70 p-3">
                <div
                  className={cn(
                    'flex size-12 shrink-0 flex-col items-center justify-center rounded-xl',
                    days <= 2 ? 'bg-accent/60 text-accent-foreground' : 'bg-secondary/70 text-secondary-foreground',
                  )}
                >
                  <span className="text-[10px] font-bold uppercase">{formatDate(item.date, { month: 'short' })}</span>
                  <span className="text-lg leading-none font-extrabold tabular-nums">
                    {formatDate(item.date, { day: 'numeric' })}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 font-bold leading-snug">
                    <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="sr-only">{item.kind === 'task' ? 'Task:' : 'Event:'}</span>
                    <span className="truncate">{item.title}</span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <CategoryChip categoryId={item.categoryId} />
                    <span className="text-xs font-semibold text-muted-foreground">
                      {formatRelativeDay(item.date, today)}
                      {item.time ? ` · ${formatTime(item.time)}` : ''}
                    </span>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </PlannerCard>
  )
}
