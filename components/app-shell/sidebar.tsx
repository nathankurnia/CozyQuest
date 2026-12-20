'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Leaf } from 'lucide-react'
import { FocusStatus } from '@/components/focus/focus-card'
import { SpotifyPlayer } from '@/components/spotify/spotify-player'
import { cn } from '@/lib/utils'
import { ScheduleMenu } from './schedule-menu'
import { SearchButton } from './search'
import { ThemeButton } from './theme-button'
import { Logo } from './logo'
import { NAV_ITEMS, isNavActive } from './nav-items'

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col overflow-y-auto bg-sidebar text-sidebar-foreground lg:flex">
      <Image
        src="/images/sidebar-leaves.png"
        alt=""
        fill
        sizes="256px"
        className="-z-10 object-cover"
        priority
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-sidebar/55" />

      <div className="px-5 pt-6 pb-5">
        <Logo />
      </div>

      <div className="px-5 pb-2"><SearchButton /></div>

      <nav aria-label="Main" className="px-3">
        <ul className="flex flex-col gap-1">
          {NAV_ITEMS.filter(item=>item.href!=='/activities').map(({ href, label, icon: Icon }) => {
            if(href==='/calendar') return <ScheduleMenu key={href}  />
            const active = isNavActive(pathname, href)
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[15px] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/70',
                    active
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-[0_3px_0_rgba(0,0,0,0.18)]'
                      : 'text-sidebar-foreground/90 hover:bg-white/10 hover:text-sidebar-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-7 items-center justify-center rounded-lg',
                      active ? 'bg-sidebar-primary-foreground/10 text-sidebar-primary-foreground' : 'bg-black/15',
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  {label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <div className="px-5 py-3"><ThemeButton /></div>

      <div className="mt-auto px-4 pt-6 pb-5">
        <FocusStatus />
        <SpotifyPlayer className="mb-4 shadow-[0_4px_0_rgba(0,0,0,0.2)]" />
        <div className="sidebar-tip paper relative rounded-2xl border-2 border-[#d9c79f] bg-[#f3ead6] p-3 pr-20 text-[#3b3322] shadow-[0_4px_0_rgba(0,0,0,0.2)]">
          <p className="flex items-center gap-1.5 font-display text-sm font-semibold">
            <Leaf className="size-3.5 text-primary" aria-hidden="true" />
            {"Today's tip"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#5a5038]">
            Plan your hardest task for the morning, when your energy is fresh.
          </p>
          <Image
            src="/images/navbar-character.webp"
            alt=""
            width={88}
            height={210}
            className="pointer-events-none absolute right-2 bottom-0 h-32 w-auto object-contain"
          />
        </div>
      </div>
    </aside>
  )
}
