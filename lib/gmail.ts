import { Capacitor } from '@capacitor/core'
import { readState, writeState } from '@/lib/device-storage'
import { toMessage, toSummary, type GmailMessage, type MailMessage, type MailSummary } from '@/lib/mail'

// Read-only: CozyQuest can never send, change or delete mail.
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? ''
const API = 'https://gmail.googleapis.com/gmail/v1/users/me'
const TOKEN_KEY = 'cozyquest-gmail-v1'

/** In the Windows app the main process signs in and holds the client secret of its desktop client. */
interface DesktopTokens { accessToken: string; expiresIn: number; refreshToken?: string; scope?: string }
interface GmailBridge {
  available(): Promise<boolean>
  authorize(hint: string): Promise<DesktopTokens | { cancelled: true } | { denied: true }>
  refresh(refreshToken: string): Promise<DesktopTokens | { expired: true }>
}
declare global {
  interface Window {
    cozyGmail?: GmailBridge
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

interface Tokens { accessToken: string; expiresAt: number; refreshToken?: string; email: string }
export type GmailAccount = { connected: false } | { connected: true; email: string; expired: boolean }
export type MailView = 'important' | 'inbox' | 'unread'

/** An error whose message is safe to show as is. */
export class GmailError extends Error {}
/** The sign-in has ended; the user has to connect again. */
export class GmailSignInError extends GmailError {}

export async function gmailAvailable() {
  if (window.cozyGmail) return window.cozyGmail.available()
  return CLIENT_ID !== '' && Capacitor.getPlatform() === 'web'
}

async function loadTokens(): Promise<Tokens | null> {
  const saved = await readState(TOKEN_KEY)
  if (!saved) return null
  try { return JSON.parse(saved) } catch { return null }
}
const saveTokens = (tokens: Tokens | null) => writeState(TOKEN_KEY, tokens ? JSON.stringify(tokens) : '')

// Only one refresh at a time, across tabs.
function exclusive<T>(task: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request(TOKEN_KEY, task) : task()
}

const fromDesktop = (tokens: DesktopTokens, email: string, previous?: string): Tokens => ({
  accessToken: tokens.accessToken,
  expiresAt: Date.now() + tokens.expiresIn * 1000,
  refreshToken: tokens.refreshToken ?? previous,
  email,
})

/** Returns null when the user has to connect again. */
function accessToken(rejected?: string): Promise<string | null> {
  return exclusive(async () => {
    const tokens = await loadTokens()
    if (!tokens) return null
    if (tokens.accessToken !== rejected && tokens.expiresAt > Date.now() + 60_000) return tokens.accessToken
    // The web sign-in has no refresh token: Google wants a click for a new one.
    if (!window.cozyGmail || !tokens.refreshToken) return null
    const fresh = await window.cozyGmail.refresh(tokens.refreshToken)
    if ('expired' in fresh) {
      await saveTokens({ ...tokens, refreshToken: undefined, expiresAt: 0 })
      return null
    }
    const next = fromDesktop(fresh, tokens.email, tokens.refreshToken)
    await saveTokens(next)
    return next.accessToken
  })
}

export async function getAccount(): Promise<GmailAccount> {
  const tokens = await loadTokens()
  if (!tokens) return { connected: false }
  return { connected: true, email: tokens.email, expired: !(await accessToken()) }
}

async function gmail<T>(path: string): Promise<T> {
  let token = await accessToken()
  for (let attempt = 0; token; attempt++) {
    const response = await fetch(API + path, { headers: { Authorization: `Bearer ${token}` } })
    if (response.ok) return response.json()
    if (response.status === 401 && attempt === 0) { token = await accessToken(token); continue }
    if (response.status === 401) break
    if (response.status === 403) throw new GmailError('Gmail did not allow CozyQuest to read your mail. Connect again and allow access.')
    if (response.status === 429) throw new GmailError('Gmail is busy. Please try again in a minute.')
    throw new GmailError('Gmail is unavailable right now. Please try again.')
  }
  throw new GmailSignInError('Your Gmail sign-in has ended. Connect again to see your mail.')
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
    script.onerror = () => { gis = undefined; reject(new GmailError('Google sign-in could not be loaded. Check your connection.')) }
    document.head.append(script)
  })
}

function webSignIn(hint: string) {
  return new Promise<{ accessToken: string; expiresIn: number }>((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: SCOPE, login_hint: hint || undefined,
      callback: (response) => {
        if (response.error || !response.access_token) return reject(new GmailError('Gmail access was not granted.'))
        // Google lets people untick the permission on its consent screen.
        if (!response.scope?.split(' ').includes(SCOPE)) return reject(new GmailError('Allow CozyQuest to read your email to use Mail.'))
        resolve({ accessToken: response.access_token, expiresIn: response.expires_in ?? 3600 })
      },
      error_callback: (error) => reject(error.type === 'popup_closed' ? null
        : new GmailError(error.type === 'popup_failed_to_open' ? 'Allow pop-ups for CozyQuest to sign in to Google.' : 'Google sign-in did not work. Please try again.')),
    })
    client.requestAccessToken({ prompt: hint ? '' : 'consent' })
  })
}

/** Resolves false when the user closes the sign-in. */
export async function connectGmail(): Promise<boolean> {
  const previous = await loadTokens()
  const hint = previous?.email ?? ''
  let tokens: Tokens
  if (window.cozyGmail) {
    const result = await window.cozyGmail.authorize(hint)
    if ('cancelled' in result) return false
    if ('denied' in result) throw new GmailError('Gmail access was not granted.')
    if (!result.scope?.split(' ').includes(SCOPE)) throw new GmailError('Allow CozyQuest to read your email to use Mail.')
    tokens = fromDesktop(result, hint)
  } else {
    if (!window.isSecureContext) throw new GmailError('Gmail sign-in needs HTTPS or http://127.0.0.1.')
    await prepareGmailSignIn()
    let result
    try { result = await webSignIn(hint) } catch (e) { if (e === null) return false; throw e }
    tokens = { accessToken: result.accessToken, expiresAt: Date.now() + result.expiresIn * 1000, email: hint }
  }
  // Ask Gmail which account this is, so a different account is never mixed up with the old one.
  const profile = await fetch(`${API}/profile`, { headers: { Authorization: `Bearer ${tokens.accessToken}` } })
  if (!profile.ok) throw new GmailError('Gmail could not be reached. Please try again.')
  tokens.email = (await profile.json()).emailAddress
  await exclusive(() => saveTokens(tokens))
  return true
}

export async function disconnectGmail() {
  const tokens = await loadTokens()
  await exclusive(() => saveTokens(null))
  // Also withdraws the permission at Google. Not essential, so failures are ignored.
  const token = tokens?.refreshToken ?? tokens?.accessToken
  if (token) await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token }) }).catch(() => {})
}

// --- Mail ---

const QUERIES: Record<MailView, string> = {
  important: 'labelIds=INBOX&labelIds=IMPORTANT',
  inbox: 'labelIds=INBOX',
  unread: 'labelIds=INBOX&labelIds=UNREAD',
}

export async function listMail(view: MailView, limit: number): Promise<MailSummary[]> {
  const { messages = [] } = await gmail<{ messages?: { id: string }[] }>(`/messages?maxResults=${limit}&${QUERIES[view]}`)
  const fields = ['From', 'Subject', 'Date'].map((name) => `metadataHeaders=${name}`).join('&')
  const full = await Promise.all(messages.map(({ id }) => gmail<GmailMessage>(`/messages/${id}?format=metadata&${fields}`)))
  return full.map(toSummary).sort((a, b) => b.date - a.date)
}

export const readMail = async (id: string): Promise<MailMessage> => toMessage(await gmail<GmailMessage>(`/messages/${encodeURIComponent(id)}?format=full`))

export const gmailLink = (mail: MailSummary, email: string) =>
  `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(email)}#all/${mail.threadId}`
