import { ListChecks } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/planner/page-header'
import { AddTaskButton } from '@/components/planner/task-form-dialog'
import { TaskBoard } from '@/components/tasks/task-board'

export const metadata: Metadata = { title: 'Tasks' }

export default function TasksPage() {
  return (
    <>
      <PageHeader icon={ListChecks} title="Tasks" description="Everything on your list, sorted by when it's due." action={<AddTaskButton />} />
      <TaskBoard />
    </>
  )
}
