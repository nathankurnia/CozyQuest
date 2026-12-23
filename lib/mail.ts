/** Reads Gmail API messages. No browser APIs, so it can be tested on its own. */

export interface MailAddress { name: string; email: string }
export interface MailSummary {
  id: string
  threadId: string
  from: MailAddress
  subject: string
  snippet: string
  /** Timestamp in milliseconds. */
  date: number
  unread: boolean
  important: boolean
  starred: boolean
  /** The page of this message on the web, when the service gives one. */
  link?: string
}
export interface MailMessage extends MailSummary {
  to: string
  html?: string
  text?: string
}

interface Header { name: string; value: string }
export interface GmailPart {
  mimeType?: string
  filename?: string
  headers?: Header[]
  body?: { data?: string; size?: number; attachmentId?: string }
  parts?: GmailPart[]
}
export interface GmailMessage {
  id: string
  threadId: string
  labelIds?: string[]
  snippet?: string
  internalDate?: string
  payload?: GmailPart
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
/** Gmail sends snippets with HTML entities. */
export const decodeEntities = (text: string) => text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
  if (code[0] !== '#') return ENTITIES[code.toLowerCase()] ?? match
  const number = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1))
  return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : match
})

export const header = (part: GmailPart | undefined, name: string) =>
  part?.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? ''

/** "Ann Lee <ann@example.com>" becomes { name: 'Ann Lee', email: 'ann@example.com' }. */
export function parseAddress(value: string): MailAddress {
  const match = value.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/)
  if (match) return { name: match[1].trim() || match[2], email: match[2].trim() }
  const email = value.trim()
  return { name: email, email }
}

export function toSummary(message: GmailMessage): MailSummary {
  const labels = message.labelIds ?? []
  return {
    id: message.id,
    threadId: message.threadId,
    from: parseAddress(header(message.payload, 'From')),
    subject: header(message.payload, 'Subject').trim() || '(no subject)',
    snippet: decodeEntities(message.snippet ?? ''),
    date: Number(message.internalDate) || Date.parse(header(message.payload, 'Date')) || 0,
    unread: labels.includes('UNREAD'),
    important: labels.includes('IMPORTANT'),
    starred: labels.includes('STARRED'),
  }
}

/** Body data is base64url, in the character set of its part. */
export function decodeBody(data: string, charset = 'utf-8') {
  const binary = atob(data.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  try { return new TextDecoder(charset).decode(bytes) } catch { return new TextDecoder().decode(bytes) }
}

const charsetOf = (part: GmailPart) => header(part, 'Content-Type').match(/charset="?([^";\s]+)/i)?.[1]

/** Finds the HTML and plain text versions, leaving attachments out. */
export function readBody(part: GmailPart | undefined, found: { html?: string; text?: string } = {}) {
  if (!part) return found
  const type = part.mimeType?.toLowerCase() ?? ''
  const isFile = !!part.filename || /attachment/i.test(header(part, 'Content-Disposition'))
  if (!isFile && part.body?.data && (type === 'text/html' || type === 'text/plain')) {
    const key = type === 'text/html' ? 'html' : 'text'
    found[key] ??= decodeBody(part.body.data, charsetOf(part))
  }
  for (const child of part.parts ?? []) readBody(child, found)
  return found
}

export const toMessage = (message: GmailMessage): MailMessage => ({
  ...toSummary(message),
  to: header(message.payload, 'To'),
  ...readBody(message.payload),
})

/**
 * The page for a sandboxed frame. Its policy blocks scripts and anything loaded from the internet,
 * such as tracking pixels, unless the user chooses to show images. Links open outside the frame.
 */
export function mailDocument(html: string, showImages: boolean) {
  const images = showImages ? 'data: cid: https:' : 'data: cid:'
  const body = html.replace(/<meta[^>]+http-equiv\s*=\s*["']?refresh[^>]*>/gi, '')
  return `<!doctype html><html><head><meta charset="utf-8">`
    + `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${images}; style-src 'unsafe-inline'${showImages ? ' https:' : ''}; font-src data:${showImages ? ' https:' : ''}">`
    + `<base target="_blank"><style>body{margin:0;padding:12px;font:14px/1.5 system-ui,sans-serif;color:#222;background:#fff;overflow-wrap:anywhere}img{max-width:100%;height:auto}</style>`
    + `</head><body>${body}</body></html>`
}

export function hasRemoteImages(html: string) {
  return /<img[^>]+src\s*=\s*["']?https?:/i.test(html) || /url\(\s*["']?https?:/i.test(html)
}

/** "3:05 PM" today, "Dec 18" this year, "Dec 18, 2025" before. */
export function formatMailDate(date: number, now = Date.now()) {
  const day = new Date(date), today = new Date(now)
  if (day.toDateString() === today.toDateString()) return day.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return day.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(day.getFullYear() !== today.getFullYear() && { year: 'numeric' }) })
}
