'use client'

import { useEffect, useState } from 'react'
import useSWR, { useSWRConfig } from 'swr'
import {
  MailError, MailSignInError, accountLabel, connectMail, disconnectMail, getAccounts, listMail, mailProviders, prepareGmailSignIn, starMail,
  type AccountMail, type MailProvider, type MailView,
} from '@/lib/mailbox'

const ACCOUNTS_KEY = 'mail-accounts'
const MINUTE = 60_000

export const mailError = (error: unknown) => error instanceof MailError ? error.message : 'Something went wrong with your mail. Please try again.'

export function useMailAccounts() {
  const { data: providers } = useSWR('mail-providers', mailProviders, { revalidateOnFocus: false })
  const accounts = useSWR(providers?.length ? ACCOUNTS_KEY : null, getAccounts, { revalidateOnFocus: true })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const gmail = providers?.includes('gmail')
  useEffect(() => { if (gmail) void prepareGmailSignIn().catch(() => {}) }, [gmail])

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try { await task(); await accounts.mutate() }
    catch (e) { setError(mailError(e)) }
    finally { setBusy(false) }
  }
  return {
    providers,
    accounts: accounts.data,
    busy,
    error,
    /** Without an address, the service asks which account to add. */
    connect: (provider: MailProvider, email?: string) => run(() => connectMail(provider, email)),
    disconnect: (id: string) => run(() => disconnectMail(id)),
  }
}

/** Mail of one account, or of all of them. Refreshes every two minutes and when the app comes back into view. */
export function useMail(view: MailView, limit: number, only?: string) {
  const { data: accounts, mutate } = useSWR(ACCOUNTS_KEY, getAccounts, { revalidateOnFocus: true })
  const ids = accounts?.filter((a) => !a.expired && (!only || a.id === only)).map((a) => a.id) ?? []
  const { data, error, ...rest } = useSWR(ids.length ? ['mail', view, limit, ...ids] : null, () => listMail(ids, view, limit), {
    refreshInterval: 2 * MINUTE,
    revalidateOnFocus: true,
    onError: (e) => { if (e instanceof MailSignInError) void mutate() },
    onSuccess: ({ failed }) => { if (failed.some((f) => f.error instanceof MailSignInError)) void mutate() },
  })
  return {
    ...rest,
    data: data?.mail,
    errors: error ? [mailError(error)] : data?.failed.map((f) => `${accountLabel(f.account)}: ${mailError(f.error)}`) ?? [],
  }
}

type MailData = Awaited<ReturnType<typeof listMail>>
const isList = (key: unknown): key is unknown[] => Array.isArray(key) && key[0] === 'mail'

/** Shows the star at once in every list, then saves it. Resolves false when it could not be saved. */
export function useStar() {
  const { mutate } = useSWRConfig()
  return async (mail: AccountMail, starred: boolean) => {
    const show = (value: boolean) => mutate<MailData>(isList, (data) => data && {
      ...data, mail: data.mail.map((m) => m.id === mail.id && m.account === mail.account ? { ...m, starred: value } : m),
    }, { revalidate: false })
    void show(starred)
    try { await starMail(mail, starred) } catch { void show(!starred); return false }
    void mutate((key) => isList(key) && key[1] === 'starred')
    return true
  }
}
