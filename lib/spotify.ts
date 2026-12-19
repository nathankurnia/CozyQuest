import { Capacitor, registerPlugin } from '@capacitor/core'
import { readState, writeState } from '@/lib/device-storage'

// Authorization Code with PKCE: runs entirely on the device, so there is no client secret.
const CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID ?? ''
const SCOPES = 'user-read-playback-state user-modify-playback-state'
const ACCOUNTS = 'https://accounts.spotify.com'
const API = 'https://api.spotify.com/v1/me/player'
const TOKEN_KEY = 'cozyquest-spotify-v1'
const PENDING_KEY = 'cozyquest-spotify-login'
const IOS_REDIRECT = 'com.cozyquest.planner://spotify/callback'

/** Native shells open the system login and resolve with the callback URL, or no URL if it was abandoned. */
interface SpotifyAuthBridge {
  authorize(options: { query: string }): Promise<{ url?: string }>
}
declare global { interface Window { cozySpotify?: SpotifyAuthBridge } }
const iosAuth = registerPlugin<SpotifyAuthBridge>('SpotifyAuth')

interface Tokens { accessToken: string; refreshToken: string; expiresAt: number }
interface PendingLogin { state: string; verifier: string }

export type SpotifyCommand = 'play' | 'pause' | 'next' | 'previous'
export interface NowPlaying {
  title: string
  subtitle: string
  artwork?: string
  url?: string
  device?: string
  isPlaying: boolean
  disabled: Record<SpotifyCommand, boolean>
}
export type SpotifyState = { connected: false } | { connected: true; playing: NowPlaying | null }

/** An error whose message is safe to show as is. */
export class SpotifyError extends Error {}

export const spotifyConfigured = CLIENT_ID !== ''

// --- Tokens ---

async function loadTokens(): Promise<Tokens | null> {
  const saved = await readState(TOKEN_KEY)
  if (!saved) return null
  try { return JSON.parse(saved) } catch { return null }
}

// Refresh tokens can rotate, so only one tab or request may change them at a time.
let queue: Promise<unknown> = Promise.resolve()
function exclusive<T>(task: () => Promise<T>): Promise<T> {
  if (navigator.locks) return navigator.locks.request(TOKEN_KEY, task)
  const result = queue.then(task)
  queue = result.catch(() => {})
  return result
}

/** Returns null when Spotify rejects the grant, meaning the user has to sign in again. */
async function requestTokens(params: Record<string, string>, previousRefresh = ''): Promise<Tokens | null> {
  const response = await fetch(`${ACCOUNTS}/api/token`, {
    method: 'POST',
    body: new URLSearchParams({ client_id: CLIENT_ID, ...params }),
  })
  const body = await response.json().catch(() => ({}))
  if (response.ok) return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token ?? previousRefresh,
    expiresAt: Date.now() + body.expires_in * 1000,
  }
  if (body.error === 'invalid_grant') return null
  if (body.error === 'invalid_client') throw new SpotifyError('The Spotify Client ID is not valid.')
  throw new SpotifyError('Spotify sign-in is unavailable right now. Please try again.')
}

function accessToken(rejected?: string): Promise<string | null> {
  return exclusive(async () => {
    const tokens = await loadTokens()
    if (!tokens) return null
    if (tokens.accessToken !== rejected && tokens.expiresAt > Date.now() + 60_000) return tokens.accessToken
    const fresh = await requestTokens(
      { grant_type: 'refresh_token', refresh_token: tokens.refreshToken }, tokens.refreshToken)
    await writeState(TOKEN_KEY, fresh ? JSON.stringify(fresh) : '')
    return fresh?.accessToken ?? null
  })
}

export function disconnectSpotify() {
  return exclusive(() => writeState(TOKEN_KEY, ''))
}

// --- Sign in ---

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const randomString = () => base64url(crypto.getRandomValues(new Uint8Array(48)))

async function finishLogin(callbackUrl: string, pending: PendingLogin) {
  const [redirectUri, query] = callbackUrl.split('?')
  const params = new URLSearchParams(query?.split('#')[0])
  if (params.get('state') !== pending.state) throw new SpotifyError('This Spotify sign-in has expired. Please try again.')
  if (params.get('error') === 'access_denied') throw new SpotifyError('Spotify access was not granted.')
  const code = params.get('code')
  if (!code) throw new SpotifyError('Spotify could not complete the sign-in. Please try again.')
  const tokens = await requestTokens(
    { grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: pending.verifier })
  if (!tokens) throw new SpotifyError('This Spotify sign-in has expired. Please try again.')
  await exclusive(() => writeState(TOKEN_KEY, JSON.stringify(tokens)))
}

/** On the web this leaves the page; in the native apps it resolves once sign-in ends. */
export async function connectSpotify() {
  if (!window.isSecureContext) throw new SpotifyError('Spotify sign-in needs HTTPS or http://localhost.')
  const pending: PendingLogin = { state: randomString(), verifier: randomString() }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pending.verifier))
  const params = new URLSearchParams({
    client_id: CLIENT_ID, response_type: 'code', scope: SCOPES, state: pending.state,
    code_challenge_method: 'S256', code_challenge: base64url(new Uint8Array(digest)),
  })

  const ios = Capacitor.getPlatform() === 'ios'
  if (ios) params.set('redirect_uri', IOS_REDIRECT)
  const native = window.cozySpotify ?? (ios ? iosAuth : null)
  if (native) {
    const { url } = await native.authorize({ query: params.toString() })
    if (url) await finishLogin(url, pending)
    return
  }

  // Spotify does not accept "localhost" as a redirect host, only the loopback IP.
  const redirect = new URL('/spotify/callback', window.location.origin)
  if (redirect.hostname === 'localhost') redirect.hostname = '127.0.0.1'
  params.set('redirect_uri', redirect.href)
  window.localStorage.setItem(PENDING_KEY, JSON.stringify(pending))
  window.location.assign(`${ACCOUNTS}/authorize?${params}`)
}

/** Runs on /spotify/callback. Returns false while the browser is moving back to localhost. */
export async function completeWebLogin(): Promise<boolean> {
  const here = new URL(window.location.href)
  const saved = window.localStorage.getItem(PENDING_KEY)
  const pending: PendingLogin | null = saved ? JSON.parse(saved) : null
  if (here.hostname === '127.0.0.1' && (!pending || pending.state !== here.searchParams.get('state'))) {
    // Sign-in began on localhost, which has its own storage (and the user's planner).
    here.hostname = 'localhost'
    window.location.replace(here.href)
    return false
  }
  if (!pending) throw new SpotifyError('This Spotify sign-in has expired. Please try again.')
  window.localStorage.removeItem(PENDING_KEY)
  // The token request must repeat the redirect URI that was sent to Spotify.
  if (here.hostname === 'localhost') here.hostname = '127.0.0.1'
  await finishLogin(here.href, pending)
  return true
}

// --- Player ---

let blockedUntil = 0

/** Returns null when there is no valid sign-in. */
async function request(path: string, method = 'GET'): Promise<Response | null> {
  const send = (token: string) =>
    fetch(API + path, { method, cache: 'no-store', headers: { Authorization: `Bearer ${token}` } })

  let token = await accessToken()
  if (!token) return null
  if (Date.now() < blockedUntil) throw new SpotifyError('Spotify is busy. Please try again later.')
  let response = await send(token)
  if (response.status === 401) {
    token = await accessToken(token)
    if (!token) return null
    response = await send(token)
  }
  if (response.ok) return response

  const text = await response.text()
  if (response.status === 429) {
    const seconds = text.includes('QUOTA_EXCEEDED') ? 3600 : Number(response.headers.get('Retry-After')) || 30
    blockedUntil = Date.now() + seconds * 1000
    throw new SpotifyError('Spotify is busy. Please try again later.')
  }
  if (response.status === 404) throw new SpotifyError('Open Spotify on a device first.')
  if (response.status === 403) {
    if (text.includes('PREMIUM_REQUIRED')) throw new SpotifyError('Playback controls need Spotify Premium.')
    throw new SpotifyError(method === 'GET'
      ? 'This Spotify account does not have access to the app.'
      : 'Spotify does not allow that right now.')
  }
  throw new SpotifyError('Spotify is unavailable right now.')
}

interface PlayerResponse {
  is_playing: boolean
  currently_playing_type?: string
  device?: { name?: string; is_restricted?: boolean }
  actions?: { disallows?: Record<string, boolean | undefined> }
  item: null | {
    name: string
    external_urls?: { spotify?: string }
    artists?: { name: string }[]
    album?: { images?: { url: string }[] }
    show?: { name: string }
    images?: { url: string }[]
  }
}

export async function getSpotifyState(): Promise<SpotifyState> {
  const response = await request('?additional_types=track,episode')
  if (!response) return { connected: false }
  if (response.status === 204) return { connected: true, playing: null }
  const player: PlayerResponse = await response.json()
  const { item, device } = player
  if (!item && player.currently_playing_type !== 'ad') return { connected: true, playing: null }
  const disallows = player.actions?.disallows ?? {}
  const locked = device?.is_restricted ?? false
  return {
    connected: true,
    playing: {
      title: item?.name ?? 'Advertisement',
      subtitle: item?.artists?.map((artist) => artist.name).join(', ') ?? item?.show?.name ?? '',
      artwork: (item?.album?.images ?? item?.images)?.[0]?.url,
      url: item?.external_urls?.spotify,
      device: device?.name,
      isPlaying: player.is_playing,
      disabled: {
        play: locked || !!disallows.resuming,
        pause: locked || !!disallows.pausing,
        next: locked || !!disallows.skipping_next,
        previous: locked || !!disallows.skipping_prev,
      },
    },
  }
}

export async function sendSpotifyCommand(command: SpotifyCommand): Promise<SpotifyState> {
  const response = await request(`/${command}`, command === 'play' || command === 'pause' ? 'PUT' : 'POST')
  if (!response) return { connected: false }
  // Spotify reports the old track for a moment after accepting a command.
  await new Promise((resolve) => setTimeout(resolve, 500))
  return getSpotifyState()
}
