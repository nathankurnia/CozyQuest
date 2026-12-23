import { Capacitor, registerPlugin } from '@capacitor/core'
import { readState, writeState } from '@/lib/device-storage'

// Authorization Code with PKCE: runs entirely on the device, so there is no client secret.
const CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID ?? ''
const LIBRARY_SCOPES = ['playlist-read-private', 'user-library-read']
/** Needed for likes, listening history and creating playlists. Older sign-ins lack these. */
const EXTRA_SCOPES = ['user-library-modify', 'user-read-recently-played', 'user-top-read', 'playlist-modify-private']
const SCOPES = ['user-read-playback-state', 'user-modify-playback-state', ...LIBRARY_SCOPES, ...EXTRA_SCOPES].join(' ')
const ACCOUNTS = 'https://accounts.spotify.com'
const API = 'https://api.spotify.com/v1'
const TOKEN_KEY = 'cozyquest-spotify-v1'
const PENDING_KEY = 'cozyquest-spotify-login'
const IOS_REDIRECT = 'com.cozyquest.planner://spotify/callback'

/** Native shells open the system login and resolve with the callback URL, or no URL if it was abandoned. */
interface SpotifyAuthBridge {
  authorize(options: { query: string }): Promise<{ url?: string }>
}
declare global { interface Window { cozySpotify?: SpotifyAuthBridge } }
const iosAuth = registerPlugin<SpotifyAuthBridge>('SpotifyAuth')

/** Sign-ins made before the song list existed have no saved scope. */
interface Tokens { accessToken: string; refreshToken: string; expiresAt: number; scope?: string }
interface PendingLogin { state: string; verifier: string; returnTo?: string }

export type SpotifyCommand = 'play' | 'pause' | 'next' | 'previous'
export interface NowPlaying {
  title: string
  subtitle: string
  artwork?: string
  url?: string
  device?: string
  isPlaying: boolean
  uri?: string
  isTrack: boolean
  /** Position in milliseconds at the moment `at` (a local timestamp). */
  progress: number
  at: number
  duration: number
  /** Null when the device does not allow its volume to be changed. */
  volume: number | null
  shuffle: boolean
  repeat: SpotifyRepeat
  disabled: Record<SpotifyCommand | 'seek' | 'shuffle' | 'repeat', boolean>
}
export type SpotifyRepeat = 'off' | 'context' | 'track'
export type SpotifyState = { connected: false } | {
  connected: true
  library: boolean
  /** Whether likes, history and playlist creation were granted. */
  extras: boolean
  playing: NowPlaying | null
}

/** An error whose message is safe to show as is. */
export class SpotifyError extends Error {}
class NoDeviceError extends SpotifyError {}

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
async function requestTokens(params: Record<string, string>, previous?: Tokens): Promise<Tokens | null> {
  const response = await fetch(`${ACCOUNTS}/api/token`, {
    method: 'POST',
    body: new URLSearchParams({ client_id: CLIENT_ID, ...params }),
  })
  const body = await response.json().catch(() => ({}))
  if (response.ok) return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token ?? previous?.refreshToken ?? '',
    expiresAt: Date.now() + body.expires_in * 1000,
    scope: body.scope ?? previous?.scope,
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
      { grant_type: 'refresh_token', refresh_token: tokens.refreshToken }, tokens)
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
  window.localStorage.setItem(PENDING_KEY, JSON.stringify({ ...pending, returnTo: window.location.pathname }))
  window.location.assign(`${ACCOUNTS}/authorize?${params}`)
}

/** Runs on /spotify/callback. Returns the page to go back to, or null while the browser moves to localhost. */
export async function completeWebLogin(): Promise<string | null> {
  const here = new URL(window.location.href)
  const saved = window.localStorage.getItem(PENDING_KEY)
  const pending: PendingLogin | null = saved ? JSON.parse(saved) : null
  if (here.hostname === '127.0.0.1' && (!pending || pending.state !== here.searchParams.get('state'))) {
    // Sign-in began on localhost, which has its own storage (and the user's planner).
    here.hostname = 'localhost'
    window.location.replace(here.href)
    return null
  }
  if (!pending) throw new SpotifyError('This Spotify sign-in has expired. Please try again.')
  window.localStorage.removeItem(PENDING_KEY)
  // The token request must repeat the redirect URI that was sent to Spotify.
  if (here.hostname === 'localhost') here.hostname = '127.0.0.1'
  await finishLogin(here.href, pending)
  return pending.returnTo ?? '/'
}

// --- Requests ---

let blockedUntil = 0

/** Returns null when there is no valid sign-in. */
async function request(path: string, method = 'GET', body?: object): Promise<Response | null> {
  const send = (token: string) =>
    fetch(API + path, {
      method, cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, ...(body && { 'Content-Type': 'application/json' }) },
      ...(body && { body: JSON.stringify(body) }),
    })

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
  if (method === 'GET' && path.startsWith('/playlists/') && (response.status === 403 || response.status === 404)) {
    throw new SpotifyError('Spotify does not share the songs of this playlist.')
  }
  if (response.status === 404 && path.startsWith('/me/player')) throw new NoDeviceError('Open Spotify on a device first.')
  if (response.status === 403) {
    if (text.includes('PREMIUM_REQUIRED')) throw new SpotifyError('Playback controls need Spotify Premium.')
    throw new SpotifyError(method === 'GET'
      ? 'This Spotify account does not have access to the app.'
      : 'Spotify does not allow that right now.')
  }
  throw new SpotifyError('Spotify is unavailable right now.')
}

// --- Player ---

interface PlayerResponse {
  is_playing: boolean
  currently_playing_type?: string
  progress_ms?: number | null
  shuffle_state?: boolean
  repeat_state?: SpotifyRepeat
  device?: { id?: string | null; name?: string; is_restricted?: boolean; supports_volume?: boolean; volume_percent?: number | null }
  actions?: { disallows?: Record<string, boolean | undefined> }
  item: null | {
    name: string
    uri?: string
    duration_ms?: number
    external_urls?: { spotify?: string }
    artists?: { name: string }[]
    album?: { images?: { url: string }[] }
    show?: { name: string }
    images?: { url: string }[]
  }
}

// Spotify forgets the active device after a long pause, so the last one is remembered.
let lastDevice: string | undefined

export async function getSpotifyState(): Promise<SpotifyState> {
  const response = await request('/me/player?additional_types=track,episode')
  if (!response) return { connected: false }
  const granted = (await loadTokens())?.scope?.split(' ') ?? []
  const access = {
    connected: true as const,
    library: LIBRARY_SCOPES.every((scope) => granted.includes(scope)),
    extras: EXTRA_SCOPES.every((scope) => granted.includes(scope)),
  }
  if (response.status === 204) return { ...access, playing: null }
  const player: PlayerResponse = await response.json()
  const { item, device } = player
  if (device?.id) lastDevice = device.id
  if (!item && player.currently_playing_type !== 'ad') return { ...access, playing: null }
  const disallows = player.actions?.disallows ?? {}
  const locked = device?.is_restricted ?? false
  return {
    ...access,
    playing: {
      title: item?.name ?? 'Advertisement',
      subtitle: item?.artists?.map((artist) => artist.name).join(', ') ?? item?.show?.name ?? '',
      artwork: (item?.album?.images ?? item?.images)?.[0]?.url,
      url: item?.external_urls?.spotify,
      device: device?.name,
      isPlaying: player.is_playing,
      uri: item?.uri,
      isTrack: !!item?.uri?.startsWith('spotify:track:'),
      progress: player.progress_ms ?? 0,
      at: Date.now(),
      duration: item?.duration_ms ?? 0,
      volume: device?.supports_volume && !locked ? device.volume_percent ?? null : null,
      shuffle: player.shuffle_state ?? false,
      repeat: player.repeat_state ?? 'off',
      disabled: {
        play: locked || !!disallows.resuming,
        pause: locked || !!disallows.pausing,
        next: locked || !!disallows.skipping_next,
        previous: locked || !!disallows.skipping_prev,
        seek: locked || !!disallows.seeking,
        shuffle: locked || !!disallows.toggling_shuffle,
        repeat: locked || !!disallows.toggling_repeat_context || !!disallows.toggling_repeat_track,
      },
    },
  }
}

export async function sendSpotifyCommand(command: SpotifyCommand): Promise<SpotifyState> {
  if (command === 'play') return startPlayback()
  return change(`/me/player/${command}`, command === 'pause' ? 'PUT' : 'POST')
}

async function change(path: string, method: string, body?: object): Promise<SpotifyState> {
  const response = await request(path, method, body)
  return response ? stateAfterCommand() : { connected: false }
}

/** Without an active device, plays on the last used one, or on the only one there is. */
async function startPlayback(body?: object): Promise<SpotifyState> {
  try {
    return await change('/me/player/play', 'PUT', body)
  } catch (error) {
    if (!(error instanceof NoDeviceError)) throw error
    const devices = await getSpotifyDevices()
    const device = devices.find((item) => item.id === lastDevice) ?? (devices.length === 1 ? devices[0] : undefined)
    if (!device) throw devices.length ? new SpotifyError('Choose a device in the player first.') : error
    return change(`/me/player/play?device_id=${encodeURIComponent(device.id)}`, 'PUT', body)
  }
}

export const seekSpotify = (ms: number) => change(`/me/player/seek?position_ms=${Math.round(ms)}`, 'PUT')
export const setSpotifyVolume = (percent: number) => change(`/me/player/volume?volume_percent=${Math.round(percent)}`, 'PUT')
/** For use during a drag: changes the volume without reading the player again. */
export async function previewSpotifyVolume(percent: number) {
  if (!await request(`/me/player/volume?volume_percent=${Math.round(percent)}`, 'PUT')) throw signedOut()
}
export const setSpotifyShuffle = (on: boolean) => change(`/me/player/shuffle?state=${on}`, 'PUT')
export const setSpotifyRepeat = (mode: SpotifyRepeat) => change(`/me/player/repeat?state=${mode}`, 'PUT')
export const moveSpotify = (deviceId: string) => change('/me/player', 'PUT', { device_ids: [deviceId] })

export interface SpotifyDevice { id: string; name: string; active: boolean }

export async function getSpotifyDevices(): Promise<SpotifyDevice[]> {
  const { devices } = await getJSON<{ devices: { id: string | null; name: string; is_active: boolean; is_restricted: boolean }[] }>('/me/player/devices')
  return devices.flatMap((device) => device.id && !device.is_restricted
    ? [{ id: device.id, name: device.name, active: device.is_active }] : [])
}

export async function getSpotifyQueue(): Promise<SpotifySong[]> {
  const { queue } = await getJSON<{ queue: (SongResponse | null)[] }>('/me/player/queue')
  return toSongs(queue)
}

export async function addToSpotifyQueue(uri: string) {
  if (!await request(`/me/player/queue?uri=${encodeURIComponent(uri)}`, 'POST')) throw signedOut()
}

/** Spotify reports the old track for a moment after accepting a command. */
async function stateAfterCommand() {
  await new Promise((resolve) => setTimeout(resolve, 500))
  return getSpotifyState()
}

const signedOut = () => new SpotifyError('Please connect Spotify again.')

async function getJSON<T>(path: string): Promise<T> {
  const response = await request(path)
  if (!response) throw signedOut()
  return response.json()
}

// --- Library ---

export interface SpotifyPlaylist {
  id: string
  name: string
  owner: string
  uri: string
  total?: number
  artwork?: string
  url?: string
}
export interface SpotifySong {
  /** Place in the playlist, which also identifies a song that was added twice. */
  position: number
  title: string
  subtitle: string
  uri: string
  duration: number
  artwork?: string
  url?: string
  playable: boolean
}
/** `next` is the offset of the following page, or null on the last one. */
export interface SpotifyPage<T> { items: T[]; total: number; next: number | null }

const PAGE_SIZE = 50

interface PagingResponse<T> { items: T[]; total: number; next: string | null }
interface PlaylistResponse {
  id: string
  name: string
  uri: string
  external_urls?: { spotify?: string }
  images?: { url: string }[] | null
  items?: { total: number }
  owner?: { display_name?: string | null }
}
interface SongResponse {
  name: string
  uri: string
  duration_ms: number
  is_local?: boolean
  is_playable?: boolean
  external_urls?: { spotify?: string }
  artists?: { name: string }[]
  album?: { images?: { url: string }[] }
  show?: { name: string }
  images?: { url: string }[]
}

async function getPage<T, R>(path: string, offset: number, convert: (item: T, position: number) => R | null): Promise<SpotifyPage<R>> {
  const page = await getJSON<PagingResponse<T>>(`${path}?limit=${PAGE_SIZE}&offset=${offset}`)
  return {
    items: page.items.map((item, index) => convert(item, offset + index)).filter((item) => item !== null),
    total: page.total,
    next: page.next ? offset + PAGE_SIZE : null,
  }
}

const toPlaylist = (playlist: PlaylistResponse): SpotifyPlaylist => ({
  id: playlist.id,
  name: playlist.name,
  owner: playlist.owner?.display_name ?? '',
  uri: playlist.uri,
  total: playlist.items?.total,
  artwork: playlist.images?.[0]?.url,
  url: playlist.external_urls?.spotify,
})

const toSong = (song: SongResponse, position: number): SpotifySong => ({
  position,
  title: song.name,
  subtitle: song.artists?.map((artist) => artist.name).join(', ') ?? song.show?.name ?? '',
  uri: song.uri,
  duration: song.duration_ms,
  artwork: (song.album?.images ?? song.images)?.at(-1)?.url,
  url: song.external_urls?.spotify,
  playable: !song.is_local && song.is_playable !== false,
})
const toSongs = (songs: (SongResponse | null)[]) => songs.filter((song) => song !== null).map(toSong)

export function getSpotifyPlaylists(offset: number) {
  return getPage('/me/playlists', offset, (playlist: PlaylistResponse | null) => playlist && toPlaylist(playlist))
}

/** Every playlist, for pickers. Stops at 500 to respect Spotify's request quota. */
export async function getAllSpotifyPlaylists(): Promise<SpotifyPlaylist[]> {
  const all: SpotifyPlaylist[] = []
  for (let offset: number | null = 0; offset !== null && offset < 500;) {
    const page: SpotifyPage<SpotifyPlaylist> = await getSpotifyPlaylists(offset)
    all.push(...page.items)
    offset = page.next
  }
  return all
}

/** Songs of one playlist, or the Liked Songs when there is no playlist. */
export function getSpotifySongs(playlistId: string | null, offset: number) {
  const path = playlistId ? `/playlists/${encodeURIComponent(playlistId)}/items` : '/me/tracks'
  return getPage(path, offset, (entry: { item?: SongResponse | null; track?: SongResponse | null }, position): SpotifySong | null => {
    const song = playlistId ? entry.item : entry.track
    // Songs that were removed from Spotify leave an empty entry.
    return song ? toSong(song, position) : null
  })
}

/** Plays a playlist or artist, or a plain list of songs (Liked Songs is not a playlist to Spotify). */
export type SpotifyQueue = { contextUri: string; position?: number } | { uris: string[] }

export function playSpotify(queue: SpotifyQueue): Promise<SpotifyState> {
  return startPlayback('uris' in queue
    ? { uris: queue.uris }
    : { context_uri: queue.contextUri, ...(queue.position != null && { offset: { position: queue.position } }) })
}

export async function isSpotifySaved(uri: string): Promise<boolean> {
  return (await getJSON<boolean[]>(`/me/library/contains?uris=${encodeURIComponent(uri)}`))[0] ?? false
}

export async function saveToSpotify(uri: string, saved: boolean) {
  if (!await request(`/me/library?uris=${encodeURIComponent(uri)}`, saved ? 'PUT' : 'DELETE')) throw signedOut()
}

/** Creates a private playlist with up to 100 songs. */
export async function createSpotifyPlaylist(name: string, uris: string[]): Promise<SpotifyPlaylist> {
  const created = await request('/me/playlists', 'POST', { name, public: false, description: 'Made with CozyQuest' })
  if (!created) throw signedOut()
  const playlist = toPlaylist(await created.json())
  if (!await request(`/playlists/${encodeURIComponent(playlist.id)}/items`, 'POST', { uris: uris.slice(0, 100) })) throw signedOut()
  return playlist
}

// --- Discover ---

export interface SpotifyArtist { uri: string; name: string; artwork?: string }

export async function searchSpotify(query: string): Promise<{ songs: SpotifySong[]; playlists: SpotifyPlaylist[] }> {
  // Ten results of each type is the most Spotify returns.
  const params = new URLSearchParams({ q: query, type: 'track,playlist', limit: '10' })
  const found = await getJSON<{
    tracks?: { items: (SongResponse | null)[] }
    playlists?: { items: (PlaylistResponse | null)[] }
  }>(`/search?${params}`)
  return {
    songs: toSongs(found.tracks?.items ?? []),
    playlists: (found.playlists?.items ?? []).filter((playlist) => playlist !== null).map(toPlaylist),
  }
}

export async function getRecentSpotifySongs(): Promise<SpotifySong[]> {
  const { items } = await getJSON<{ items: { track: SongResponse | null }[] }>('/me/player/recently-played?limit=50')
  const unique = new Map(items.flatMap(({ track }) => track ? [[track.uri, track] as const] : []))
  return toSongs([...unique.values()])
}

export async function getTopSpotifySongs(): Promise<SpotifySong[]> {
  return toSongs((await getJSON<{ items: (SongResponse | null)[] }>('/me/top/tracks?limit=50&time_range=short_term')).items)
}

export async function getTopSpotifyArtists(): Promise<SpotifyArtist[]> {
  const { items } = await getJSON<{ items: { uri: string; name: string; images?: { url: string }[] }[] }>('/me/top/artists?limit=20&time_range=short_term')
  return items.map((artist) => ({ uri: artist.uri, name: artist.name, artwork: artist.images?.at(-1)?.url }))
}
