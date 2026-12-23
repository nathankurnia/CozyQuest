'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PlannerCard } from '@/components/planner/planner-card'
import { accountLabel, type MailView } from '@/lib/mailbox'
import { cn } from '@/lib/utils'
import { ConnectButtons, ConnectMail, MailList } from './mail-list'
import { useMailAccounts } from './use-mail'

const VIEWS: { value: MailView; label: string }[] = [
  { value: 'important', label: 'Important' },
  { value: 'unread', label: 'Unread' },
  { value: 'inbox', label: 'Inbox' },
  { value: 'starred', label: 'Starred' },
]

export function MailBox() {
  const [view, setView] = useState<MailView>('important')
  const [picked, setPicked] = useState('')
  const { accounts = [] } = useMailAccounts()
  // Back to all accounts when the chosen one was disconnected.
  const only = accounts.some((a) => a.id === picked) ? picked : undefined
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
      <div role="radiogroup" aria-label="Show" className="flex w-fit gap-1 rounded-xl bg-muted p-1">
        {VIEWS.map((v) => (
          <button key={v.value} type="button" role="radio" aria-checked={view === v.value} onClick={() => setView(v.value)}
            className={cn('rounded-lg px-4 py-1.5 text-sm font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60',
              view === v.value ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
            {v.label}
          </button>
        ))}
      </div>
      {accounts.length > 1 && (
        <select aria-label="Mail account" value={only ?? ''} onChange={(e) => setPicked(e.target.value)}
          className="h-10 max-w-full min-w-0 rounded-xl border bg-card px-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
          <option value="">All accounts</option>
          {accounts.map(({ id }) => <option key={id} value={id}>{accountLabel(id)}</option>)}
        </select>
      )}
      </div>
      <PlannerCard title={VIEWS.find((v) => v.value === view)!.label} icon={Mail} headingId="mail-view">
        <MailList key={`${view}/${only}`} view={view} only={only} limit={30} />
      </PlannerCard>
    </div>
  )
}

/** The newest important mail, for the dashboard. Hidden where Gmail cannot be used. */
export function ImportantMail({ className }: { className?: string }) {
  const { providers } = useMailAccounts()
  if (!providers?.length) return null
  return (
    <PlannerCard title="Important mail" icon={Mail} description="From your inbox" className={className}
      action={<Link href="/mail" className="rounded-md text-sm font-bold text-primary underline-offset-4 hover:underline">View all</Link>}>
      <MailList view="important" limit={5} compact />
    </PlannerCard>
  )
}

export function MailSettings() {
  const { providers, accounts, busy, error, connect, disconnect } = useMailAccounts()
  // The desktop app can use Outlook, but was built without a Microsoft client.
  const outlookMissing = providers && !providers.includes('outlook') && !!window.cozyOutlook
  return (
    <PlannerCard title="Mail accounts" icon={Mail} description="Read your inboxes in CozyQuest. It can never send or delete mail.">
      {accounts?.length ? (
        <div className="flex flex-col items-start gap-3">
          <ul className="flex w-full flex-col gap-2">
            {accounts.map(({ id, email, provider, expired }) => (
              <li key={id} className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 flex-1 basis-40 truncate text-sm"><strong>{accountLabel(id)}</strong>{expired && ' · Signed out'}</p>
                {expired && <Button className="rounded-xl" aria-label={`Reconnect ${accountLabel(id)}`} disabled={busy} onClick={() => connect(provider, email)}>Reconnect</Button>}
                <Button className="rounded-xl" variant="outline" aria-label={`Disconnect ${accountLabel(id)}`} disabled={busy} onClick={() => disconnect(id)}>Disconnect</Button>
              </li>
            ))}
          </ul>
          <ConnectButtons another {...{ busy, providers, connect }} />
          {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
        </div>
      ) : (
        <ConnectMail compact />
      )}
      {outlookMissing && <p className="mt-3 text-xs text-muted-foreground">To connect Outlook, add a Microsoft Client ID (see README).</p>}
    </PlannerCard>
  )
}
