'use client'

import { useState } from 'react'
import { ListPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { firstRepeat } from '@/lib/planner/repeat'
import type { CategoryId, Priority, PlannerTask } from '@/lib/planner/types'
import { cn } from '@/lib/utils'
import { CategoryField } from './category-field'
import { FieldBlock } from './event-form-dialog'
import { usePlanner } from './planner-provider'
import { RepeatFields, draftRepeat, readRepeat, repeatDay } from './repeat-fields'

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

export function AddTaskButton({
  defaultDate,
  variant = 'default',
  className,
  label = 'Add task',
}: {
  defaultDate?: string
  variant?: 'default' | 'outline' | 'secondary'
  className?: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant={variant} className={cn('rounded-xl font-bold', className)} onClick={() => setOpen(true)}>
        <ListPlus aria-hidden="true" />
        {label}
      </Button>
      <TaskFormDialog open={open} onOpenChange={setOpen} defaultDate={defaultDate} />
    </>
  )
}

export function TaskFormDialog({
  open,
  onOpenChange,
  defaultDate,
  task,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultDate?: string
  task?: PlannerTask
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl bg-card p-6 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">{task ? 'Edit task' : 'New task'}</DialogTitle>
          <DialogDescription>Capture something you need to get done.</DialogDescription>
        </DialogHeader>
        {open && <TaskForm defaultDate={defaultDate} task={task} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function TaskForm({ defaultDate, task, onDone }: { defaultDate?: string; task?: PlannerTask; onDone: () => void }) {
  const { categories, today, addTask, updateTask } = usePlanner()
  const [title, setTitle] = useState(task?.title ?? '')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? defaultDate ?? today)
  const [categoryId, setCategoryId] = useState<CategoryId>(task?.categoryId ?? categories[categories.length > 3 ? 3 : 0].id)
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium')
  const [notes, setNotes] = useState(task?.notes ?? '')
  const [draft, setDraft] = useState(() => draftRepeat(dueDate, task?.repeat))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = 'Give your task a name.'
    if (!dueDate) next.dueDate = 'Pick a due date.'
    const { repeat, error, untilError } = readRepeat(draft, dueDate)
    if (error) next.repeat = error
    if (untilError) next.until = untilError
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSaving(true)
    const payload = { title: title.trim(), dueDate: repeat ? firstRepeat(repeat, dueDate) : dueDate, repeat, categoryId, priority, notes: notes.trim() || undefined }
    if (task) await updateTask({ ...task, ...payload })
    else await addTask(payload)
    setSaving(false)
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <FieldBlock id="task-title" label="Task" error={errors.title}>
        <Input
          id="task-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Finish reading chapter 4"
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? 'task-title-error' : undefined}
          autoFocus
          className="h-10 rounded-xl bg-background"
        />
      </FieldBlock>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FieldBlock id="task-due" label="Due" error={errors.dueDate}>
          <Input
            id="task-due"
            type="date"
            value={dueDate}
            onChange={(e) => {
              setDueDate(e.target.value)
              if (e.target.value) setDraft({ ...draft, ...repeatDay(e.target.value, draft.weekdays) })
            }}
            aria-invalid={!!errors.dueDate}
            className="h-10 rounded-xl bg-background"
          />
        </FieldBlock>
        <FieldBlock id="task-priority" label="Priority">
          <Select items={PRIORITY_OPTIONS} value={priority} onValueChange={(v) => v && setPriority(v as Priority)}>
            <SelectTrigger id="task-priority" className="w-full rounded-xl bg-background data-[size=default]:h-10">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITY_OPTIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldBlock>
      </div>

      <RepeatFields id="task" draft={draft} date={dueDate} error={errors.repeat} untilError={errors.until} onChange={(next) => {
        setDraft(next)
        setErrors(({ repeat: _, until: __, ...rest }) => rest)
      }} />
      {draft.every !== 'none' && <p className="-mt-2 text-xs text-muted-foreground">When you complete it, the next one is added.</p>}

      <CategoryField id="task-category" value={categoryId} onChange={setCategoryId} />

      <FieldBlock id="task-notes" label="Notes" hint="Optional">
        <Textarea
          id="task-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="rounded-xl bg-background"
        />
      </FieldBlock>

      <DialogFooter className="-mx-6 -mb-6 mt-2 rounded-b-3xl bg-muted/60 px-6">
        <Button type="button" variant="outline" className="rounded-xl" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" className="rounded-xl font-bold" disabled={saving}>
          {saving ? 'Saving…' : task ? 'Update task' : 'Save task'}
        </Button>
      </DialogFooter>
    </form>
  )
}
