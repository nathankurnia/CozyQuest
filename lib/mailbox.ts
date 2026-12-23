import { Capacitor } from '@capacitor/core'
import { readState, writeState } from '@/lib/device-storage'
import { OUTLOOK_FIELDS, toOutlookMessage, toOutlookSummary, type OutlookMessage } from '@/lib/outlook'
import { toMessage, toSummary, type GmailMessage, type MailMessage, type MailSummary } from '@/lib/mail'

// Read-only: CozyQuest can never send, change or delete mail.
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ''
const API = {
  gmail: 'https://gmail.googleapis.com/gmail/v1/users/me',
  outlook: 'https://graph.microsoft.com/v1.0/me',
}
// Holds the Outlook accounts too; the name is from when there was only Gmail.
const TOKEN_KEY = 'cozyquest-gmail-v1'
const STARS_KEY = 'cozyquest-mail-stars-v1'

/** In the Windows app the main process signs in and holds the client secret of its desktop client. */
interface DesktopTokens { accessToken: string; expiresIn: number; refreshToken?: string; scope?: string }
interface MailBridge {
  available(): Promise<boolean>
  authorize(hint: string): Promise<DesktopTokens | { cancelled: true } | { denied: true }>
  refresh(refreshToken: string): Promise<DesktopTokens | { expired: true }>
}
declare global {
  interface Window {
    cozyGmail?: MailBridge
    cozyOutlook?: MailBridge
    google?: { accounts: { oauth2: {
      initTokenClient(config: {
        client_id: string; scope: string; login_hint?: string
        callback: (response: { access_token?: string; expires_in?: number; scope?: string; error?: string }) => void
        error_callback?: (error: { type: string }) => void
      }): { requestAccessToken(options?: { prompt?: string }): void }
      revoke(token: string, done?: () => void): void
    } } }
  }
}

export type MailProvider = 'gmail' | 'outlook'
export const PROVIDER_NAMES: Record<MailProvider, string> = { gmail: 'Gmail', outlook: 'Outlook' }
/** Accounts saved before Outlook was added have no provider. */
interface Tokens { accessToken: string; expiresAt: number; refreshToken?: string; email: string; provider?: MailProvider }
export interface MailAccount { id: string; email: string; provider: MailProvider; expired: boolean }
export interface AccountMail extends MailSummary {
  /** The account's id. Message ids are only unique within one account. */
  account: string
  /** Starred in Gmail or flagged in Outlook, before the user's own choice in CozyQuest. */
  starredThere: boolean
}
export type MailView = 'important' | 'inbox' | 'unread' | 'starred'

/** An error whose message is safe to show as is. */
export class MailError extends Error {}
/** The sign-in has ended; the user has to connect again. */
export class MailSignInError extends MailError {}
class MailMissingError extends MailError {}

const bridge = (provider: MailProvider) => provider === 'outlook' ? window.cozyOutlook : window.cozyGmail
// One address can be both a Gmail and a Microsoft account.
const accountId = (provider: MailProvider, email: string) => provider === 'outlook' ? `outlook:${email}` : email
const idOf = (tokens: Tokens) => accountId(tokens.provider ?? 'gmail', tokens.email)
const providerOf = (id: string): MailProvider => id.startsWith('outlook:') ? 'outlook' : 'gmail'
export const accountLabel = (id: string) => providerOf(id) === 'outlook' ? `${id.slice('outlook:'.length)} (Outlook)` : id

/** The services that can be connected in this version. Outlook needs the Windows app. */
export async function mailProviders(): Promise<MailProvider[]> {
  const gmail = window.cozyGmail ? await window.cozyGmail.available() : CLIENT_ID !== '' && Capacitor.getPlatform() === 'web'
  const outlook = !!await window.cozyOutlook?.available()
  return [...(gmail ? ['gmail' as const] : []), ...(outlook ? ['outlook' as const] : [])]
}

/** Every connected account, in the order they were added. */
async function loadTokens(): Promise<Tokens[]> {
  const saved = await readState(TOKEN_KEY)
  if (!saved) return []
  try {
    const value = JSON.parse(saved)
    // Up to version 1.0.3 a single account was saved, without a list.
    return Array.isArray(value) ? value : value ? [value] : []
  } catch { return [] }
}
const saveTokens = (accounts: Tokens[]) => writeState(TOKEN_KEY, accounts.length ? JSON.stringify(accounts) : '')
/** Replaces the account with the same address, or adds it. Call it inside `exclusive`. */
async function putTokens(tokens: Tokens) {
  const accounts = await loadTokens()
  const index = accounts.findIndex((a) => idOf(a) === idOf(tokens))
  await saveTokens(index < 0 ? [...accounts, tokens] : accounts.with(index, tokens))
}

// Only one refresh at a time, across tabs.
function exclusive<T>(task: () => Promise<T>, key = TOKEN_KEY): Promise<T> {
  return navigator.locks ? navigator.locks.request(key, task) : task()
}

const fromDesktop = (tokens: DesktopTokens, provider: MailProvider, email: string, previous?: string): Tokens => ({
  accessToken: tokens.accessToken,
  expiresAt: Date.now() + tokens.expiresIn * 1000,
  refreshToken: tokens.refreshToken ?? previous,
  email,
  provider,
})

/** Returns null when the user has to connect again. */
function accessToken(id: string, rejected?: string): Promise<string | null> {
  return exclusive(async () => {
    const tokens = (await loadTokens()).find((a) => idOf(a) === id)
    if (!tokens) return null
    if (tokens.accessToken !== rejected && tokens.expiresAt > Date.now() + 60_000) return tokens.accessToken
    // The web sign-in has no refresh token: Google wants a click for a new one.
    const desktop = bridge(providerOf(id))
    if (!desktop || !tokens.refreshToken) return null
    const fresh = await desktop.refresh(tokens.refreshToken)
    if ('expired' in fresh) {
      await putTokens({ ...tokens, refreshToken: undefined, expiresAt: 0 })
      return null
    }
    const next = fromDesktop(fresh, providerOf(id), tokens.email, tokens.refreshToken)
    await putTokens(next)
    return next.accessToken
  })
}

export async function getAccounts(): Promise<MailAccount[]> {
  const accounts = await loadTokens()
  return Promise.all(accounts.map(async (tokens) => {
    const id = idOf(tokens)
    return {
      id, email: tokens.email, provider: providerOf(id),
      // Being offline does not end a sign-in; reading mail reports that error.
      expired: await accessToken(id).then((token) => !token, () => false),
    }
  }))
}

async function request<T>(id: string, path: string): Promise<T> {
  const provider = providerOf(id), name = PROVIDER_NAMES[provider]
  let token = await accessToken(id)
  for (let attempt = 0; token; attempt++) {
    const response = await fetch(API[provider] + path, { headers: {
      Authorization: `Bearer ${token}`,
      // Keeps a message's id the same when it moves to another folder, so its star is not lost.
      ...(provider === 'outlook' && { Prefer: 'IdType="ImmutableId"' }),
    } })
    if (response.ok) return response.json()
    if (response.status === 401 && attempt === 0) { token = await accessToken(id, token); continue }
    if (response.status === 401) break
    if (response.status === 403) throw new MailError(`${name} did not allow CozyQuest to read your mail. Connect again and allow access.`)
    if (response.status === 404) throw new MailMissingError('This message is no longer there.')
    if (response.status === 429) throw new MailError(`${name} is busy. Please try again in a minute.`)
    throw new MailError(`${name} is unavailable right now. Please try again.`)
  }
  throw new MailSignInError(`Your ${name} sign-in has ended. Connect again to see your mail.`)
}

// --- Sign in ---

let gis: Promise<void> | undefined
/** Loaded ahead of the click, so Google's window opens straight from it and is not blocked. */
export function prepareGmailSignIn() {
  if (window.cozyGmail || window.google?.accounts) return Promise.resolve()
  return gis ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => { gis = undefined; reject(new MailError('Google sign-in could not be loaded. Check your connection.')) }
    document.head.append(script)
  })
}

function webSignIn(hint: string) {
  return new Promise<{ accessToken: string; expiresIn: number }>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: SCOPE, login_hint: hint || undefined,
      callback: (response) => {
        if (response.error || !response.access_token) return reject(new MailError('Gmail access was not granted.'))
        // Google lets people untick the permission on its consent screen.
        if (!response.scope?.split(' ').includes(SCOPE)) return reject(new MailError('Allow CozyQuest to read your email to use Mail.'))
        resolve({ accessToken: response.access_token, expiresIn: response.expires_in ?? 3600 })
      },
      error_callback: (error) => reject(error.type === 'popup_closed' ? null
        : new MailError(error.type === 'popup_failed_to_open' ? 'Allow pop-ups for CozyQuest to sign in to Google.' : 'Google sign-in did not work. Please try again.')),
    })
    client.requestAccessToken({ prompt: hint ? '' : 'select_account consent' })
  })
}

const canRead = (provider: MailProvider, scope = '') => scope.split(' ').some((s) =>
  provider === 'gmail' ? s === SCOPE : /(^|\/)mail\.read$/i.test(s))

/** Asks the service which account this is, so accounts are never mixed up. */
async function readAddress(provider: MailProvider, token: string): Promise<string> {
  const response = await fetch(API[provider] + (provider === 'gmail' ? '/profile' : '?$select=mail,userPrincipalName'), { headers: { Authorization: `Bearer ${token}` } })
  const profile = response.ok ? await response.json() : {}
  const email = provider === 'gmail' ? profile.emailAddress : profile.mail || profile.userPrincipalName
  if (!email) throw new MailError(`${PROVIDER_NAMES[provider]} could not be reached. Please try again.`)
  return email
}

/** Adds an account, or signs in again to the one in `hint`. Resolves false when the user closes the sign-in. */
export async function connectMail(provider: MailProvider, hint = ''): Promise<boolean> {
  let tokens: Tokens
  const desktop = bridge(provider)
  if (desktop) {
    const result = await desktop.authorize(hint)
    if ('cancelled' in result) return false
    if ('denied' in result) throw new MailError(`${PROVIDER_NAMES[provider]} access was not granted.`)
    if (!canRead(provider, result.scope)) throw new MailError('Allow CozyQuest to read your email to use Mail.')
    tokens = fromDesktop(result, provider, hint)
  } else {
    if (provider !== 'gmail') throw new MailError('Outlook can only be connected in the Windows app.')
    if (!window.isSecureContext) throw new MailError('Gmail sign-in needs HTTPS or http://127.0.0.1.')
    await prepareGmailSignIn()
    let result
    try { result = await webSignIn(hint) } catch (e) { if (e === null) return false; throw e }
    tokens = { accessToken: result.accessToken, expiresAt: Date.now() + result.expiresIn * 1000, email: hint, provider }
  }
  tokens.email = await readAddress(provider, tokens.accessToken)
  await exclusive(() => putTokens(tokens))
  return true
}

/** Stars are kept, so they are back when the account is connected again. */
export async function disconnectMail(id: string) {
  const tokens = await exclusive(async () => {
    const accounts = await loadTokens()
    await saveTokens(accounts.filter((a) => idOf(a) !== id))
    return accounts.find((a) => idOf(a) === id)
  })
  // Also withdraws the permission at Google. Not essential, so failures are ignored. Microsoft has no such request.
  const token = tokens?.refreshToken ?? tokens?.accessToken
  if (token && providerOf(id) === 'gmail') await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token }) }).catch(() => {})
}

// --- Stars ---

/** Only what differs from Gmail or Outlook: account id, then message id, then starred or not. */
type Stars = Record<string, Record<string, boolean>>

async function loadStars(): Promise<Stars> {
  try { return JSON.parse(await readState(STARS_KEY) || '{}') } catch { return {} }
}

/** Saved in CozyQuest only: the permission to read mail does not allow changing it. */
export function starMail(mail: AccountMail, starred: boolean) {
  return exclusive(async () => {
    const stars = await loadStars()
    const { [mail.id]: _, ...rest } = stars[mail.account] ?? {}
    stars[mail.account] = starred === mail.starredThere ? rest : { ...rest, [mail.id]: starred }
    await writeState(STARS_KEY, JSON.stringify(stars))
  }, STARS_KEY)
}

// --- Mail ---

const GMAIL_QUERIES: Record<MailView, string> = {
  important: 'labelIds=INBOX&labelIds=IMPORTANT',
  inbox: 'labelIds=INBOX',
  unread: 'labelIds=INBOX&labelIds=UNREAD',
  starred: 'labelIds=STARRED',
}
// Graph wants the property it sorts by first in the filter as well.
const OUTLOOK_FILTERS: Record<MailView, string> = {
  important: "receivedDateTime ge 1900-01-01T00:00:00Z and importance eq 'high'",
  inbox: '',
  unread: 'receivedDateTime ge 1900-01-01T00:00:00Z and isRead eq false',
  starred: "receivedDateTime ge 1900-01-01T00:00:00Z and flag/flagStatus eq 'flagged'",
}

async function readSummary(id: string, message: string): Promise<MailSummary> {
  const path = `/messages/${encodeURIComponent(message)}`
  if (providerOf(id) === 'outlook') return toOutlookSummary(await request<OutlookMessage>(id, `${path}?$select=${OUTLOOK_FIELDS}`))
  const fields = ['From', 'Subject', 'Date'].map((name) => `metadataHeaders=${name}`).join('&')
  return toSummary(await request<GmailMessage>(id, `${path}?format=metadata&${fields}`))
}

/** A few at a time, so the services do not refuse a long list. Deleted messages are left out. */
async function readSummaries(id: string, messages: string[]) {
  const found: MailSummary[] = []
  for (let i = 0; i < messages.length; i += 30) {
    const part = await Promise.all(messages.slice(i, i + 30).map((message) => readSummary(id, message)
      .catch((error) => { if (error instanceof MailMissingError) return null; throw error })))
    found.push(...part.filter((mail) => mail !== null))
  }
  return found
}

async function listFrom(id: string, view: MailView, limit: number): Promise<MailSummary[]> {
  if (providerOf(id) === 'gmail') {
    const { messages = [] } = await request<{ messages?: { id: string }[] }>(id, `/messages?maxResults=${limit}&${GMAIL_QUERIES[view]}`)
    return readSummaries(id, messages.map((m) => m.id))
  }
  const params = [`$top=${limit}`, `$select=${OUTLOOK_FIELDS}`, `$orderby=${encodeURIComponent('receivedDateTime desc')}`]
  if (OUTLOOK_FILTERS[view]) params.push(`$filter=${encodeURIComponent(OUTLOOK_FILTERS[view])}`)
  const { value } = await request<{ value: OutlookMessage[] }>(id, `/mailFolders/inbox/messages?${params.join('&')}`)
  return value.map(toOutlookSummary)
}

async function listAccount(id: string, view: MailView, limit: number): Promise<AccountMail[]> {
  const list = await listFrom(id, view, limit)
  // Read last, so a star set in the meantime counts.
  const stars = (await loadStars())[id] ?? {}
  if (view === 'starred') {
    const listed = new Set(list.map((mail) => mail.id))
    list.push(...await readSummaries(id, Object.keys(stars).filter((message) => stars[message] && !listed.has(message))))
  }
  const mail = list.map((m) => ({ ...m, account: id, starredThere: m.starred, starred: stars[m.id] ?? m.starred }))
  return view === 'starred' ? mail.filter((m) => m.starred) : mail
}

/** The newest mail of all the accounts together. One failing account does not hide the others. */
export async function listMail(ids: string[], view: MailView, limit: number) {
  const results = await Promise.allSettled(ids.map((id) => listAccount(id, view, limit)))
  const failed = results.flatMap((r, i) => r.status === 'rejected' ? [{ account: ids[i], error: r.reason as unknown }] : [])
  if (failed.length && failed.length === ids.length) throw failed[0].error
  const mail = results.flatMap((r) => r.status === 'fulfilled' ? r.value : []).sort((a, b) => b.date - a.date)
  // Every starred message is shown: the user picked them.
  return { mail: view === 'starred' ? mail : mail.slice(0, limit), failed }
}

export async function readMail(id: string, message: string): Promise<MailMessage> {
  const path = `/messages/${encodeURIComponent(message)}`
  return providerOf(id) === 'outlook'
    ? toOutlookMessage(await request<OutlookMessage>(id, `${path}?$select=${OUTLOOK_FIELDS},toRecipients,body`))
    : toMessage(await request<GmailMessage>(id, `${path}?format=full`))
}

export const mailLink = (mail: AccountMail) => providerOf(mail.account) === 'outlook'
  ? { name: 'Outlook', url: mail.link ?? 'https://outlook.live.com/mail/' }
  : { name: 'Gmail', url: `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(mail.account)}#all/${mail.threadId}` }
