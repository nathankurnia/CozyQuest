import type { MailMessage, MailSummary } from '@/lib/mail'

/** Reads Microsoft Graph messages. No browser APIs, so it can be tested on its own. */

interface Recipient { emailAddress?: { name?: string; address?: string } }
export interface OutlookMessage {
  id: string
  conversationId?: string
  subject?: string | null
  bodyPreview?: string
  receivedDateTime?: string
  isRead?: boolean
  importance?: string
  flag?: { flagStatus?: string }
  from?: Recipient
  toRecipients?: Recipient[]
  webLink?: string
  body?: { contentType?: string; content?: string }
}

export const OUTLOOK_FIELDS = 'id,conversationId,subject,bodyPreview,receivedDateTime,isRead,importance,flag,from,webLink'

export function toOutlookSummary(message: OutlookMessage): MailSummary {
  const { name, address } = message.from?.emailAddress ?? {}
  return {
    id: message.id,
    threadId: message.conversationId ?? '',
    from: { name: name || address || '(unknown sender)', email: address || name || '' },
    subject: message.subject?.trim() || '(no subject)',
    snippet: (message.bodyPreview ?? '').replace(/\s+/g, ' ').trim(),
    date: Date.parse(message.receivedDateTime ?? '') || 0,
    unread: message.isRead === false,
    important: message.importance === 'high',
    starred: message.flag?.flagStatus === 'flagged',
    link: message.webLink,
  }
}

export function toOutlookMessage(message: OutlookMessage): MailMessage {
  const content = message.body?.content ?? ''
  return {
    ...toOutlookSummary(message),
    to: (message.toRecipients ?? []).map((r) => r.emailAddress?.address).filter(Boolean).join(', '),
    ...(message.body?.contentType?.toLowerCase() === 'html' ? { html: content } : { text: content }),
  }
}
