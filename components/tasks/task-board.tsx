'use client'

import { useState } from 'react'
import { CalendarCheck, CalendarRange, CircleAlert, Hourglass, Sun, type LucideIcon } from 'lucide-react'
import { EmptyState } from '@/components/planner/empty-state'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { AddTaskButton } from '@/components/planner/task-form-dialog'
import { TaskItem } from '@/components/planner/task-item'
import { Skeleton } from '@/components/ui/skeleton'
import { addDays } from '@/lib/planner/date'
import type { PlannerTask } from '@/lib/planner/types'
import { cn } from '@/lib/utils'

type Filter = 'open' | 'done' | 'all'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'open', label: 'To do' },
  { value: 'done', label: 'Completed' },
  { value: 'all', label: 'All' },
]

export function TaskBoard() {
  const { isLoading, today, tasks } = usePlanner()
  const [filter, setFilter] = useState<Filter>('open')

  const visible = tasks
    .filter((t) => (filter === 'all' ? true : filter === 'done' ? t.completed : !t.completed))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

  const weekEnd = addDays(today, 7)
  const groups: { title: string; icon: LucideIcon; items: PlannerTask[] }[] = [
    { title: 'Overdue', icon: CircleAlert, items: visible.filter((t) => t.dueDate < today && !t.completed) },
    { title: 'Today', icon: Sun, items: visible.filter((t) => t.dueDate === today) },
    { title: 'Next 7 days', icon: CalendarRange, items: visible.filter((t) => t.dueDate > today && t.dueDate <= weekEnd) },
    { title: 'Later', icon: Hourglass, items: visible.filter((t) => t.dueDate > weekEnd) },
    { title: 'Earlier', icon: CalendarCheck, items: visible.filter((t) => t.dueDate < today && t.completed) },
  ].filter((g) => g.items.length > 0)
  // What needs attention now sits beside what comes later, so columns stay balanced.
  const isNow = (title: string) => title === 'Overdue' || title === 'Today'
  const columns = [groups.filter((g) => isNow(g.title)), groups.filter((g) => !isNow(g.title))].filter((c) => c.length > 0)

  return (
    <div className="flex flex-col gap-5">
      <div role="radiogroup" aria-label="Filter tasks" className="flex w-fit gap-1 rounded-xl bg-muted p-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="radio"
            aria-checked={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              'rounded-lg px-4 py-1.5 text-sm font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
              filter === f.value ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-3xl" />
      ) : groups.length === 0 ? (
        <EmptyState
          title={filter === 'done' ? 'Nothing completed yet' : 'Your list is clear'}
          description={filter === 'done' ? 'Check off a task and it will show up here.' : 'Add a task to start your next little quest.'}
          action={<AddTaskButton variant="outline" />}
        />
      ) : (
        <div className={cn('grid grid-cols-1 items-start gap-5', columns.length > 1 && 'lg:grid-cols-2')}>
          {columns.map((column) => (
            <div key={column[0].title} className="grid min-w-0 gap-5">
              {column.map((group) => (
                <PlannerCard
                  key={group.title}
                  title={group.title}
                  icon={group.icon}
                  description={`${group.items.length} ${group.items.length === 1 ? 'task' : 'tasks'}`}
                >
                  <ul className="-mx-3 flex flex-col">
                    {group.items.map((task) => (
                      <TaskItem key={task.id} task={task} showDue />
                    ))}
                  </ul>
                </PlannerCard>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
