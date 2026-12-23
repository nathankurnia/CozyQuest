'use client'

import { useState } from 'react'

import { Pencil, Repeat, Timer, Trash2 } from 'lucide-react'
import { useStartFocus } from '@/components/focus/focus-card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { formatDuration, formatRelativeDay } from '@/lib/planner/date'
import { describeRepeat } from '@/lib/planner/repeat'
import type { PlannerTask } from '@/lib/planner/types'
import { cn } from '@/lib/utils'
import { CategoryChip, PriorityChip } from './category-chip'
import { usePlanner } from './planner-provider'
import { TaskFormDialog } from './task-form-dialog'

export function TaskItem({ task, showDue = false }: { task: PlannerTask; showDue?: boolean }) {
  const { toggleTask, deleteTask, today, preferences } = usePlanner()
  const startFocus = useStartFocus()
  const focused = (preferences.focusLog ?? []).reduce((sum, e) => e.taskId === task.id ? sum + e.minutes : sum, 0)
  const [editing, setEditing] = useState(false)
  const checkboxId = `task-${task.id}`
  const overdue = !task.completed && task.dueDate < today

  return (
    <li className="group flex items-start gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-muted/60">
      <Checkbox
        id={checkboxId}
        checked={task.completed}
        onCheckedChange={() => toggleTask(task.id)}
        className="mt-0.5 size-5 rounded-md border-2 border-cat-sage data-checked:border-primary"
      />
      <div className="min-w-0 flex-1">
        <label
          htmlFor={checkboxId}
          className={cn(
            'block cursor-pointer font-semibold leading-snug text-pretty',
            task.completed && 'text-muted-foreground line-through decoration-cat-sage decoration-2',
          )}
        >
          {task.title}
        </label>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <CategoryChip categoryId={task.categoryId} />
          {!task.completed && <PriorityChip priority={task.priority} />}
          {showDue && (
            <span className={cn('text-xs font-semibold', overdue ? 'text-destructive' : 'text-muted-foreground')}>
              {overdue ? 'Overdue · ' : ''}
              {formatRelativeDay(task.dueDate, today)}
            </span>
          )}
          {focused > 0 && (
            <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              <Timer className="size-3.5" aria-hidden="true" />
              {formatDuration(focused)} focused
            </span>
          )}
          {task.repeat && (
            <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              <Repeat className="size-3.5" aria-hidden="true" />
              {describeRepeat(task.repeat)}
            </span>
          )}
        </div>
      </div>
      {!task.completed && (
        <Button variant="ghost" size="icon-sm" className="rounded-lg text-muted-foreground" title="Start focus with music"
          onClick={() => startFocus(task.title, task.categoryId, task.id)} aria-label={`Start focus: ${task.title}`}>
          <Timer aria-hidden="true" />
        </Button>
      )}
      <Button variant="ghost" size="icon-sm" className="rounded-lg text-muted-foreground" onClick={() => setEditing(true)} aria-label={`Edit task: ${task.title}`}>
        <Pencil aria-hidden="true" />
      </Button>
      <TaskFormDialog open={editing} onOpenChange={setEditing} task={task} />
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-lg text-muted-foreground hover:text-destructive"
        onClick={() => deleteTask(task.id)}
        aria-label={`Delete task: ${task.title}`}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </li>
  )
}
