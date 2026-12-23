'use client'

import { useState } from 'react'
import { ExternalLink, ImageOff, Mail, Plus, RefreshCw, Star } from 'lucide-react'
import { EmptyState } from '@/components/planner/empty-state'
import { Button, buttonVariants } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import useSWR from 'swr'
import { PROVIDER_NAMES, accountLabel, mailLink, readMail, type AccountMail, type MailView } from '@/lib/mailbox'
import { formatMailDate, hasRemoteImages, mailDocument } from '@/lib/mail'
import { cn } from '@/lib/utils'
import { mailError, useMail, useMailAccounts, useStar } from './use-mail'

/** One button for each service that can be connected here. */
export function ConnectButtons({ another = false, busy, providers, connect }: { another?: boolean } & Pick<ReturnType<typeof useMailAccounts>, 'busy' | 'providers' | 'connect'>) {
  return (
    <div className="flex flex-wrap gap-2">
      {providers?.map((provider) => (
        <Button key={provider} className="rounded-xl font-bold" disabled={busy} onClick={() => connect(provider)}>
          {another ? <Plus aria-hidden="true" /> : <Mail aria-hidden="true" />} {another ? 'Add' : 'Connect'} {PROVIDER_NAMES[provider]}
        </Button>
      ))}
    </div>
  )
}

/** Shown while no account is connected, and for each account whose sign-in has ended. */
export function ConnectMail({ compact = false, only }: { compact?: boolean; only?: string }) {
  const { providers, accounts, busy, error, connect } = useMailAccounts()
  if (!providers || (providers.length && !accounts)) return null
  if (!providers.length) return (
    <p className="text-sm text-muted-foreground">
      {compact ? 'Mail is not set up in this version.' : 'Add a Google or Microsoft Client ID to connect your mail (see README). The iOS app cannot connect mail yet.'}
    </p>
  )
  const expired = accounts!.filter((a) => a.expired && (!only || a.id === only))
  if (accounts!.length && !expired.length) return null
  return (
    <div className={cn('flex flex-col items-start gap-2', !compact && 'rounded-2xl border border-dashed bg-background/40 p-5')}>
      {expired.length ? expired.map(({ id, email, provider }) => (
        <div key={id} className="flex w-full flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 basis-40 text-sm break-words">Your sign-in for {accountLabel(id)} has ended.</p>
          <Button className="rounded-xl font-bold" aria-label={`Reconnect ${accountLabel(id)}`} disabled={busy} onClick={() => connect(provider, email)}>
            <Mail aria-hidden="true" /> Reconnect
          </Button>
        </div>
      )) : (
        <>
          <p className="text-sm">See your inbox and important messages here. CozyQuest can only read your mail, never send or delete it.</p>
          <ConnectButtons {...{ busy, providers, connect }} />
        </>
      )}
      {busy && <p role="status" className="text-sm text-muted-foreground">Waiting for the sign-in in your browser…</p>}
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    </div>
  )
}

function StarButton({ mail, onStar }: { mail: AccountMail; onStar: (mail: AccountMail) => void }) {
  return (
    <Button size="icon" variant="ghost" className="shrink-0 rounded-xl" aria-pressed={mail.starred} aria-label={`Star: ${mail.subject}`} title={mail.starred ? 'Remove star' : 'Star'} onClick={() => onStar(mail)}>
      <Star className={cn(mail.starred ? 'fill-current text-cat-sand' : 'text-muted-foreground')} aria-hidden="true" />
    </Button>
  )
}

const EMPTY: Record<MailView, { title: string; description?: string }> = {
  important: { title: 'No messages here', description: 'Nothing in your inbox is marked as important.' },
  unread: { title: 'All caught up' },
  inbox: { title: 'No messages here' },
  starred: { title: 'No starred messages', description: 'Select the star beside a message to keep it here.' },
}

export function MailList({ view, limit, only, compact = false }: { view: MailView; limit: number; only?: string; compact?: boolean }) {
  const { data, errors, isLoading, mutate, isValidating } = useMail(view, limit, only)
  const { accounts = [] } = useMailAccounts()
  const saveStar = useStar()
  const [starFailed, setStarFailed] = useState(false)
  const [open, setOpen] = useState<AccountMail | null>(null)
  const shown = accounts.filter((a) => !only || a.id === only)
  if (!shown.some((a) => !a.expired)) return <ConnectMail compact={compact} only={only} />
  // Says which account a message is in, when the list mixes several.
  const mixed = shown.length > 1
  const onStar = async (mail: AccountMail) => {
    const change = (starred: boolean) => setOpen((o) => o && o.id === mail.id && o.account === mail.account ? { ...o, starred } : o)
    change(!mail.starred)
    const saved = await saveStar(mail, !mail.starred)
    setStarFailed(!saved)
    if (!saved) change(mail.starred)
  }

  return (
    <>
      {shown.some((a) => a.expired) && <div className="mb-3"><ConnectMail compact only={only} /></div>}
      {!compact && (
        <div className="mb-2 flex items-center justify-between gap-2 text-sm text-muted-foreground">
          <span className="truncate">{mixed ? `${shown.length} accounts` : accountLabel(shown[0].id)}</span>
          <Button size="sm" variant="ghost" disabled={isValidating} onClick={() => void mutate()}>
            <RefreshCw className={cn(isValidating && 'animate-spin motion-reduce:animate-none')} aria-hidden="true" /> Refresh
          </Button>
        </div>
      )}
      {errors.map((error) => <p key={error} role="alert" className="mb-2 text-sm font-semibold text-destructive">{error}</p>)}
      {starFailed && <p role="alert" className="mb-2 text-sm font-semibold text-destructive">Could not save the star. Please try again.</p>}
      {isLoading ? (
        <div className="grid gap-2">{Array.from({ length: compact ? 3 : 6 }, (_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : data && !data.length ? (
        <EmptyState compact {...EMPTY[view]} />
      ) : (
        <ul className="-mx-2 flex flex-col">
          {data?.map((mail) => (
            <li key={`${mail.account}/${mail.id}`} className="flex items-start gap-1 rounded-xl hover:bg-muted/70">
              <button type="button" onClick={() => setOpen(mail)}
                className="flex min-w-0 flex-1 items-start gap-3 rounded-xl px-2 py-2.5 text-left outline-none focus-visible:bg-muted/70">
                <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', mail.unread ? 'bg-primary' : 'bg-transparent')} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className={cn('min-w-0 flex-1 truncate', mail.unread ? 'font-extrabold' : 'font-semibold')}>{mail.from.name}</span>
                    <time className="shrink-0 text-xs text-muted-foreground" dateTime={new Date(mail.date).toISOString()}>{formatMailDate(mail.date)}</time>
                  </span>
                  <span className={cn('block truncate text-sm', mail.unread && 'font-bold')}>{mail.unread && <span className="sr-only">Unread: </span>}{mail.subject}</span>
                  {!compact && <span className="block truncate text-xs text-muted-foreground">{mail.snippet}</span>}
                  {mixed && <span className="block truncate text-xs text-muted-foreground"><span className="sr-only">Account: </span>{accountLabel(mail.account)}</span>}
                </span>
              </button>
              <div className="pt-1.5"><StarButton mail={mail} onStar={onStar} /></div>
            </li>
          ))}
        </ul>
      )}
      <MailReader mail={open} onStar={onStar} onClose={() => setOpen(null)} />
    </>
  )
}

function MailReader({ mail, onStar, onClose }: { mail: AccountMail | null; onStar: (mail: AccountMail) => void; onClose: () => void }) {
  return (
    <Dialog open={!!mail} onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="flex h-[88dvh] flex-col gap-3 rounded-3xl bg-card p-5 sm:max-w-2xl">
        {mail && <Message mail={mail} onStar={onStar} />}
      </DialogContent>
    </Dialog>
  )
}

function Message({ mail, onStar }: { mail: AccountMail; onStar: (mail: AccountMail) => void }) {
  const { data, error } = useSWR(['mail-message', mail.account, mail.id], () => readMail(mail.account, mail.id), { revalidateOnFocus: false })
  const [images, setImages] = useState(false)
  const html = data?.html
  const link = mailLink(mail)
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
        <a href={link.url} target="_blank" rel="noreferrer" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
          <ExternalLink aria-hidden="true" /> Open in {link.name}
        </a>
        <Button size="sm" variant="outline" aria-pressed={mail.starred} onClick={() => onStar(mail)}>
          <Star className={cn(mail.starred && 'fill-current text-cat-sand')} aria-hidden="true" /> {mail.starred ? 'Starred' : 'Star'}
        </Button>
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
