'use client'

import { useState } from 'react'
import { ExternalLink, ImageOff, Mail, RefreshCw, Star } from 'lucide-react'
import { EmptyState } from '@/components/planner/empty-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import useSWR from 'swr'
import { gmailLink, readMail, type MailView } from '@/lib/gmail'
import { formatMailDate, hasRemoteImages, mailDocument, type MailSummary } from '@/lib/mail'
import { cn } from '@/lib/utils'
import { mailError, useGmail, useMail } from './use-gmail'

/** Shown instead of mail while Gmail is not connected or its sign-in has ended. */
export function ConnectGmail({ compact = false }: { compact?: boolean }) {
  const { available, account, busy, error, connect } = useGmail()
  if (available === undefined || (account?.connected && !account.expired)) return null
  if (!available) return (
    <p className="text-sm text-muted-foreground">
      {compact ? 'Gmail is not set up in this version.' : 'Add a Google Client ID to connect Gmail (see README). The iOS app cannot connect Gmail yet.'}
    </p>
  )
  const expired = account?.connected
  return (
    <div className={cn('flex flex-col items-start gap-2', !compact && 'rounded-2xl border border-dashed bg-background/40 p-5')}>
      <p className="text-sm">
        {expired ? `Your Gmail sign-in for ${account.email} has ended.` : 'See your inbox and important messages here. CozyQuest can only read your mail, never send or delete it.'}
      </p>
      <Button className="rounded-xl font-bold" disabled={busy} onClick={connect}>
        <Mail aria-hidden="true" /> {busy ? 'Waiting for Google…' : expired ? 'Reconnect Gmail' : 'Connect Gmail'}
      </Button>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    </div>
  )
}

export function MailList({ view, limit, compact = false }: { view: MailView; limit: number; compact?: boolean }) {
  const { data, error, isLoading, mutate, isValidating } = useMail(view, limit)
  const { account } = useGmail()
  const [open, setOpen] = useState<MailSummary | null>(null)
  if (!account?.connected || account.expired) return <ConnectGmail compact={compact} />

  return (
    <>
      {!compact && (
        <div className="mb-2 flex items-center justify-between gap-2 text-sm text-muted-foreground">
          <span className="truncate">{account.email}</span>
          <Button size="sm" variant="ghost" disabled={isValidating} onClick={() => void mutate()}>
            <RefreshCw className={cn(isValidating && 'animate-spin motion-reduce:animate-none')} aria-hidden="true" /> Refresh
          </Button>
        </div>
      )}
      {error && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">{error}</p>}
      {isLoading ? (
        <div className="grid gap-2">{Array.from({ length: compact ? 3 : 6 }, (_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : data && !data.length ? (
        <EmptyState compact title={view === 'unread' ? 'All caught up' : 'No messages here'} description={view === 'important' ? 'Gmail has not marked anything in your inbox as important.' : undefined} />
      ) : (
        <ul className="-mx-2 flex flex-col">
          {data?.map((mail) => (
            <li key={mail.id}>
              <button type="button" onClick={() => setOpen(mail)}
                className="flex w-full min-w-0 items-start gap-3 rounded-xl px-2 py-2.5 text-left outline-none hover:bg-muted/70 focus-visible:bg-muted/70">
                <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', mail.unread ? 'bg-primary' : 'bg-transparent')} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className={cn('min-w-0 flex-1 truncate', mail.unread ? 'font-extrabold' : 'font-semibold')}>{mail.from.name}</span>
                    {mail.starred && <Star className="size-3.5 shrink-0 fill-current text-cat-sand" aria-label="Starred" />}
                    <time className="shrink-0 text-xs text-muted-foreground" dateTime={new Date(mail.date).toISOString()}>{formatMailDate(mail.date)}</time>
                  </span>
                  <span className={cn('block truncate text-sm', mail.unread && 'font-bold')}>{mail.unread && <span className="sr-only">Unread: </span>}{mail.subject}</span>
                  {!compact && <span className="block truncate text-xs text-muted-foreground">{mail.snippet}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <MailReader mail={open} email={account.email} onClose={() => setOpen(null)} />
    </>
  )
}

function MailReader({ mail, email, onClose }: { mail: MailSummary | null; email: string; onClose: () => void }) {
  return (
    <Dialog open={!!mail} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="flex h-[88dvh] flex-col gap-3 rounded-3xl bg-card p-5 sm:max-w-2xl">
        {mail && <Message mail={mail} email={email} />}
      </DialogContent>
    </Dialog>
  )
}

function Message({ mail, email }: { mail: MailSummary; email: string }) {
  const { data, error } = useSWR(['gmail-message', mail.id], () => readMail(mail.id), { revalidateOnFocus: false })
  const [images, setImages] = useState(false)
  const html = data?.html
  return (
    <>
      <DialogHeader className="pr-8">
        <DialogTitle className="text-lg leading-snug font-extrabold break-words">{mail.subject}</DialogTitle>
        <DialogDescription>
          <span className="font-semibold text-foreground">{mail.from.name}</span>
          {mail.from.name !== mail.from.email && <> &lt;{mail.from.email}&gt;</>} · {new Date(mail.date).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-wrap gap-2">
        <a href={gmailLink(mail, email)} target="_blank" rel="noreferrer" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
          <ExternalLink aria-hidden="true" /> Open in Gmail
        </a>
        {html && hasRemoteImages(html) && !images && (
          <Button size="sm" variant="ghost" onClick={() => setImages(true)}><ImageOff aria-hidden="true" /> Show images</Button>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded-xl border bg-white">
        {error ? <p role="alert" className="p-4 text-sm text-destructive">{mailError(error)}</p>
          : !data ? <p role="status" className="p-4 text-sm text-muted-foreground">Opening…</p>
            : html ? (
              // No scripts and no same-origin access: the message cannot reach CozyQuest or your Google sign-in.
              <iframe title={`Message: ${mail.subject}`} sandbox="allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer"
                srcDoc={mailDocument(html, images)} className="size-full" />
            ) : (
              <pre className="size-full overflow-auto p-4 font-sans text-sm whitespace-pre-wrap text-[#222]">{data.text || mail.snippet}</pre>
            )}
      </div>
    </>
  )
}
