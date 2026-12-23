'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ScheduleMenu } from './schedule-menu'
import { SearchButton } from './search'
import { ThemeButton } from './theme-button'
import { Logo } from './logo'
import { NAV_ITEMS, isNavActive } from './nav-items'

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b-4 border-[var(--wood-dark)] bg-sidebar bg-[url('/images/sidebar-leaves.png')] bg-cover bg-center px-4 py-3 bg-blend-multiply lg:hidden">
      <div className="flex items-end gap-2">
        <Logo size="compact" />
        <Image src="/images/navbar-character.webp" alt="" width={30} height={72} className="pointer-events-none -mb-3 h-12 w-auto max-[359px]:hidden" />
      </div>
      <div className="flex items-center gap-2 max-[379px]:[&_.theme-actions>button]:hidden">
        <SearchButton compact />
        <ThemeButton />
      </div>
    </header>
  )
}

export function MobileNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t-4 border-[var(--wood-dark)] bg-sidebar bg-[url('/images/sidebar-leaves.png')] bg-cover bg-center bg-blend-multiply pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-7">
        {NAV_ITEMS.filter((item) => ['/dashboard', '/calendar', '/tasks', '/reminders', '/mail', '/music', '/settings'].includes(item.href)).map(({ href, label, icon: Icon }) => {
          if(href==='/calendar') return <ScheduleMenu key={href} mobile />
            const active = isNavActive(pathname, href)
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 px-1 pt-2.5 pb-2 text-[clamp(9px,2.7vw,11px)] font-semibold outline-none focus-visible:bg-sidebar-accent',
                  active ? 'text-sidebar-primary' : 'text-sidebar-foreground/75',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-11 max-w-full items-center justify-center rounded-full transition-colors',
                    active && 'bg-sidebar-primary text-sidebar-primary-foreground',
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                {/* Seven items share a phone's width: the dashboard gets the shorter name its icon shows. */}
                {href === '/dashboard' ? 'Home' : label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
