import { ProfileGate } from '@/components/planner/profile-form'
import { MobileHeader, MobileNav } from '@/components/app-shell/mobile-nav'
import { Sidebar } from '@/components/app-shell/sidebar'
import { PlannerProvider } from '@/components/planner/planner-provider'
import { GameProvider } from '@/components/game/game-provider'

export default function PlannerLayout({ children }: { children: React.ReactNode }) {
  return (
    <PlannerProvider>
      <ProfileGate><GameProvider>
        <Sidebar />
        <MobileHeader />
        <main className="min-h-dvh pb-28 lg:pb-10 lg:pl-64">
          <div className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">{children}</div>
        </main>
        <MobileNav />
      </GameProvider></ProfileGate>
    </PlannerProvider>
  )
}
