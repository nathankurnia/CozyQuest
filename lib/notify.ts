import { Capacitor } from '@capacitor/core'

export interface Notice { id: string; title: string; body: string }
export type NotifyPermission = 'granted' | 'denied' | 'default' | 'unsupported'
export const NOTICE_EVENT = 'cozyquest:notice'
export const NOTIFY_ALLOWED_EVENT = 'cozyquest:notify-allowed'

const isIOS = () => Capacitor.getPlatform() === 'ios'
const ios = async () => (await import('@capacitor/local-notifications')).LocalNotifications

/** Shows a notice in the app, and a system notification when the app is in the background. */
export function notify(notice: Notice) {
  window.dispatchEvent(new CustomEvent(NOTICE_EVENT, { detail: notice }))
  if (!('Notification' in window) || Notification.permission !== 'granted' || document.hasFocus()) return
  try {
    const shown = new Notification(notice.title, { body: notice.body, tag: notice.id, icon: '/apple-icon.png' })
    shown.onclick = () => { window.focus(); shown.close() }
  } catch { /* Chrome on Android has no page notifications; the notice in the app remains. */ }
}

const fromIOS = (state: string): NotifyPermission => state === 'granted' || state === 'denied' ? state : 'default'

export async function notifyPermission(): Promise<NotifyPermission> {
  if (isIOS()) return fromIOS((await (await ios()).checkPermissions()).display)
  return 'Notification' in window ? Notification.permission : 'unsupported'
}

export async function askNotifyPermission(): Promise<NotifyPermission> {
  if (isIOS()) return fromIOS((await (await ios()).requestPermissions()).display)
  return 'Notification' in window ? Notification.requestPermission() : 'unsupported'
}

// iOS stops the app in the background, so there the system gets all notifications in advance.
// It keeps at most 64. Ids 1-50 are reminders, 100 is the focus timer.
export const IOS_REMINDERS = 50
const FOCUS_ID = 100
let pending = Promise.resolve()

function replaceOnIOS(ids: number[], notices: (Notice & { number: number; at: number })[]) {
  if (!isIOS()) return
  pending = pending.then(async () => {
    const plugin = await ios()
    await plugin.cancel({ notifications: ids.map((id) => ({ id })) })
    if (!notices.length || (await plugin.checkPermissions()).display !== 'granted') return
    await plugin.schedule({ notifications: notices.map(({ number, title, body, at }) => ({ id: number, title, body, schedule: { at: new Date(at) } })) })
  }).catch((e) => console.error('Could not schedule notifications', e))
}

export const scheduleReminders = (notices: (Notice & { at: number })[]) =>
  replaceOnIOS(Array.from({ length: IOS_REMINDERS }, (_, i) => i + 1), notices.slice(0, IOS_REMINDERS).map((notice, i) => ({ ...notice, number: i + 1 })))

export const scheduleFocusEnd = (notice: (Notice & { at: number }) | null) =>
  replaceOnIOS([FOCUS_ID], notice ? [{ ...notice, number: FOCUS_ID }] : [])
