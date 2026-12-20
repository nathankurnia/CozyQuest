'use client'

import { useState } from 'react'
import { ListChecks, Plus } from 'lucide-react'
import { EmptyState } from '@/components/planner/empty-state'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { AddTaskButton } from '@/components/planner/task-form-dialog'
import { TaskItem } from '@/components/planner/task-item'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'

export function TasksToday({ className }: { className?: string }) {
  const { isLoading, today, tasks, categories, addTask } = usePlanner()
  const [draft, setDraft] = useState('')

  const todays = tasks
    .filter((t) => t.dueDate === today || (t.dueDate < today && !t.completed))
    .sort((a, b) => Number(a.completed) - Number(b.completed))
  const done = todays.filter((t) => t.completed).length
  const progress = todays.length ? Math.round((done / todays.length) * 100) : 0

  async function quickAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const title = draft.trim()
    if (!title) return
    setDraft('')
    await addTask({ title, dueDate: today, categoryId: 'personal', priority: 'medium' })
  }

  return (
    <PlannerCard
      title="Tasks for Today"
      icon={ListChecks}
      description={isLoading ? 'Loading…' : `${done} of ${todays.length} done`}
      className={className}
      action={<AddTaskButton defaultDate={today} variant="outline" label="Add" className="h-8" />}
    >
      {!isLoading && todays.length > 0 && (
        <div
          role="progressbar"
          aria-label="Today's task progress"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mb-3 h-2 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-cat-sage transition-[width] duration-500" style={{ width: `${progress}%` }} />
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-2xl" />
          ))}
        </div>
      ) : todays.length === 0 ? (
        <EmptyState compact title="No tasks for today" description="Add one below to get started." />
      ) : (
        <ul className="-mx-3 flex flex-col">
          {todays.map((task) => (
            <TaskItem key={task.id} task={task} showDue={task.dueDate !== today} />
          ))}
        </ul>
      )}

      <form onSubmit={quickAdd} className="mt-3 flex gap-2">
        <label htmlFor="quick-task" className="sr-only">
          Quick add a task for today
        </label>
        <Input
          id="quick-task"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Quick add a ${categories.find((c) => c.id === 'personal')?.label.toLowerCase() ?? ''} task…`}
          className="h-10 rounded-xl bg-background"
          disabled={isLoading}
        />
        <Button type="submit" size="icon" className="size-10 rounded-xl" aria-label="Add task" disabled={isLoading || !draft.trim()}>
          <Plus aria-hidden="true" />
        </Button>
      </form>
    </PlannerCard>
  )
}
