import { Bell } from 'lucide-react'
import type { Metadata } from 'next'
import { PageHeader } from '@/components/planner/page-header'
import { AllowNotifications } from '@/components/reminders/notification-settings'
import { ReminderList } from '@/components/reminders/reminder-list'

export const metadata: Metadata = { title: 'Reminders' }

export default function RemindersPage() {
  return (
    <>
      <PageHeader icon={Bell} title="Reminders" description="Gentle nudges before the things that matter." />
      <div className="grid gap-5">
        <AllowNotifications />
        <ReminderList />
      </div>
    </>
  )
}
