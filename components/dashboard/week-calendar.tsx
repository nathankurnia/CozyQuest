'use client'

import { CalendarRange, ChevronLeft, ChevronRight } from 'lucide-react'
import { CategoryDot } from '@/components/planner/category-chip'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { addDays, formatDate, getWeekDays } from '@/lib/planner/date'
import { cn } from '@/lib/utils'

export function WeekCalendar({ className }: { className?: string }) {
  const { isLoading, today, selectedDate, setSelectedDate, events } = usePlanner()
  const days = getWeekDays(selectedDate)
  const rangeLabel = `${formatDate(days[0], { month: 'short', day: 'numeric' })} – ${formatDate(days[6], {
    month: 'short',
    day: 'numeric',
  })}`

  return (
    <PlannerCard
      title="This Week"
      icon={CalendarRange}
      description={isLoading ? 'Loading…' : rangeLabel}
      className={className}
      action={
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-lg"
            onClick={() => setSelectedDate(addDays(selectedDate, -7))}
            aria-label="Previous week"
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-lg font-bold"
            onClick={() => setSelectedDate(today)}
            disabled={selectedDate === today}
          >
            Today
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-lg"
            onClick={() => setSelectedDate(addDays(selectedDate, 7))}
            aria-label="Next week"
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : (
        <ul className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {days.map((day) => {
            const dayEvents = events.filter((e) => e.date === day)
            const isSelected = day === selectedDate
            const isToday = day === today
            const fullLabel = formatDate(day, { weekday: 'long', month: 'long', day: 'numeric' })
            return (
              <li key={day}>
                <button
                  type="button"
                  onClick={() => setSelectedDate(day)}
                  aria-pressed={isSelected}
                  aria-label={`${fullLabel}${isToday ? ', today' : ''}, ${dayEvents.length} ${
                    dayEvents.length === 1 ? 'event' : 'events'
                  }`}
                  className={cn(
                    'flex w-full flex-col items-center gap-1 rounded-2xl px-0.5 py-2.5 transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
                    isSelected
                      ? 'bg-primary text-primary-foreground'
                      : isToday
                        ? 'bg-accent/50 text-accent-foreground hover:bg-accent/70'
                        : 'hover:bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'text-[11px] font-bold uppercase',
                      isSelected ? 'text-primary-foreground/80' : 'text-muted-foreground',
                    )}
                  >
                    {formatDate(day, { weekday: 'narrow' })}
                    <span className="hidden sm:inline">{formatDate(day, { weekday: 'short' }).slice(1)}</span>
                  </span>
                  <span className="text-lg font-extrabold tabular-nums">{formatDate(day, { day: 'numeric' })}</span>
                  <span className="flex h-2 items-center gap-0.5">
                    {dayEvents.slice(0, 3).map((e) => (
                      <CategoryDot
                        key={e.id}
                        categoryId={e.categoryId}
                        className={cn('size-1.5', isSelected && 'ring-1 ring-primary-foreground/60')}
                      />
                    ))}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </PlannerCard>
  )
}
