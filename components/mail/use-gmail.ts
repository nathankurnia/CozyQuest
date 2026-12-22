'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { GmailError, GmailSignInError, connectGmail, disconnectGmail, getAccount, gmailAvailable, listMail, prepareGmailSignIn, type MailView } from '@/lib/gmail'

export const ACCOUNT_KEY = 'gmail-account'
const MINUTE = 60_000

export const mailError = (error: unknown) => error instanceof GmailError ? error.message : 'Something went wrong with Gmail. Please try again.'

export function useGmail() {
  const available = useSWR('gmail-available', gmailAvailable, { revalidateOnFocus: false })
  const account = useSWR(available.data ? ACCOUNT_KEY : null, getAccount, { revalidateOnFocus: true })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (available.data) void prepareGmailSignIn().catch(() => {}) }, [available.data])

  return {
    available: available.data,
    account: account.data,
    busy,
    error,
    connect: async () => {
      setBusy(true)
      setError('')
      try { if (await connectGmail()) await account.mutate() }
      catch (e) { setError(mailError(e)) }
      finally { setBusy(false) }
    },
    disconnect: async () => {
      setBusy(true)
      setError('')
      try { await disconnectGmail(); await account.mutate() }
      catch (e) { setError(mailError(e)) }
      finally { setBusy(false) }
    },
  }
}

/** Refreshes every two minutes and when the app comes back into view. */
export function useMail(view: MailView, limit: number) {
  const { data: account, mutate } = useSWR(ACCOUNT_KEY, getAccount, { revalidateOnFocus: true })
  const ready = account?.connected && !account.expired
  const mail = useSWR(ready ? ['gmail', view, limit] : null, () => listMail(view, limit), {
    refreshInterval: 2 * MINUTE,
    revalidateOnFocus: true,
    onError: (e) => { if (e instanceof GmailSignInError) void mutate() },
  })
  return { ...mail, error: mail.error && mailError(mail.error) }
}
