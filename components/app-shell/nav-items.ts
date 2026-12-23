import { Bell, CalendarDays, Mail, List, House, ListChecks, Music, Settings, UserRound, DoorOpen, ShoppingBag, Timer, Trophy, type LucideIcon } from 'lucide-react'

import gamePages from '@/lib/game-pages.json'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

export const allItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: House },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/activities', label: 'Activities', icon: List },
  { href: '/tasks', label: 'Tasks', icon: ListChecks },
  { href: '/reminders', label: 'Reminders', icon: Bell },
  { href: '/focus', label: 'Focus', icon: Timer },
  { href: '/mail', label: 'Mail', icon: Mail },
  { href: '/music', label: 'Music', icon: Music },
  { href: '/room', label: 'My Room', icon: DoorOpen },
  { href: '/character', label: 'Character', icon: UserRound },
  { href: '/shop', label: 'Shop', icon: ShoppingBag },
  { href: '/quests', label: 'Quests', icon: Trophy },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export const NAV_ITEMS = allItems.filter(item => gamePages.enabled || !gamePages.routes.includes(item.href))

export function isNavActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href)
}
