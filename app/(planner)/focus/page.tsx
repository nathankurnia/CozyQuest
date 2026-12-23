import { Timer } from 'lucide-react'
import type { Metadata } from 'next'
import { FocusCard } from '@/components/focus/focus-card'
import { FocusHistory } from '@/components/focus/focus-history'
import { PageHeader } from '@/components/planner/page-header'

export const metadata: Metadata = { title: 'Focus' }

export default function FocusPage() {
  return (
    <>
      <PageHeader icon={Timer} title="Focus" description="One thing at a time, with breaks in between." />
      <div className="grid grid-cols-1 items-start gap-3.5 xl:grid-cols-2">
        <FocusCard historyLink={false} />
        <FocusHistory />
      </div>
    </>
  )
}
