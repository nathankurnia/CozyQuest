'use client'

import { usePathname } from 'next/navigation'
import { MobileHeader, MobileNav } from '@/components/app-shell/mobile-nav'
import { Search } from '@/components/app-shell/search'
import { Sidebar } from '@/components/app-shell/sidebar'
import { GameProvider } from '@/components/game/game-provider'

export function PlannerShell({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  if (path === '/') return children
  return (<GameProvider>
        <Sidebar />
        <MobileHeader />
        <main className="journal-main min-h-dvh pb-28 lg:pb-10 lg:pl-64">
          <div className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">{children}</div>
        </main>
        <MobileNav />
        <Search />
      </GameProvider>)
}
