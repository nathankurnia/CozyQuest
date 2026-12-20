import { CalendarDays } from 'lucide-react'
import type { Metadata } from 'next'
import { CalendarWorkspace } from '@/components/calendar/calendar-workspace'
import { AddEventButton } from '@/components/planner/event-form-dialog'
import { PageHeader } from '@/components/planner/page-header'

export const metadata: Metadata = { title: 'Calendar' }

export default function CalendarPage() {
  return (
    <>
      <PageHeader icon={CalendarDays} title="Calendar" description="Plan your day, week, or month." action={<AddEventButton />} />
      <CalendarWorkspace />
    </>
  )
}
