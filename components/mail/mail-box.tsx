'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PlannerCard } from '@/components/planner/planner-card'
import type { MailView } from '@/lib/gmail'
import { cn } from '@/lib/utils'
import { ConnectGmail, MailList } from './mail-list'
import { useGmail } from './use-gmail'

const VIEWS: { value: MailView; label: string }[] = [
  { value: 'important', label: 'Important' },
  { value: 'unread', label: 'Unread' },
  { value: 'inbox', label: 'Inbox' },
]

export function MailBox() {
  const [view, setView] = useState<MailView>('important')
  return (
    <div className="flex flex-col gap-4">
      <div role="radiogroup" aria-label="Show" className="flex w-fit gap-1 rounded-xl bg-muted p-1">
        {VIEWS.map((v) => (
          <button key={v.value} type="button" role="radio" aria-checked={view === v.value} onClick={() => setView(v.value)}
            className={cn('rounded-lg px-4 py-1.5 text-sm font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
              view === v.value ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
            {v.label}
          </button>
        ))}
      </div>
      <PlannerCard title={VIEWS.find((v) => v.value === view)!.label} icon={Mail} headingId="mail-view">
        <MailList key={view} view={view} limit={30} />
      </PlannerCard>
    </div>
  )
}

/** The newest important mail, for the dashboard. Hidden where Gmail cannot be used. */
export function ImportantMail({ className }: { className?: string }) {
  const { available } = useGmail()
  if (!available) return null
  return (
    <PlannerCard title="Important mail" icon={Mail} description="From your Gmail inbox" className={className}
      action={<Link href="/mail" className="rounded-md text-sm font-bold text-primary underline-offset-4 hover:underline">View all</Link>}>
      <MailList view="important" limit={5} compact />
    </PlannerCard>
  )
}

export function GmailSettings() {
  const { available, account, busy, error, disconnect } = useGmail()
  return (
    <PlannerCard title="Gmail" icon={Mail} description="Read your inbox in CozyQuest. It can never send or delete mail.">
      {account?.connected ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 basis-40 truncate text-sm">Connected as <strong>{account.email}</strong></p>
          <Button className="rounded-xl" variant="outline" disabled={busy} onClick={disconnect}>Disconnect Gmail</Button>
        </div>
      ) : available === false ? (
        <p className="text-sm">Add a Google Client ID to connect Gmail (see README). The iOS app cannot connect Gmail yet.</p>
      ) : (
        <ConnectGmail compact />
      )}
      {account?.connected && account.expired && <div className="mt-3"><ConnectGmail compact /></div>}
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{error}</p>}
    </PlannerCard>
  )
}
