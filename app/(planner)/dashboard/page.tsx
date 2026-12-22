import gamePages from '@/lib/game-pages.json'
import { DashboardGameCard } from '@/components/game/dashboard-game-card'
import { DashboardHero } from '@/components/dashboard/dashboard-hero'
import { TasksToday } from '@/components/dashboard/tasks-today'
import { TodaysSchedule } from '@/components/dashboard/todays-schedule'
import { UpcomingDeadlines } from '@/components/dashboard/upcoming-deadlines'
import { WeekCalendar } from '@/components/dashboard/week-calendar'
import { WeeklyOverview } from '@/components/dashboard/weekly-overview'
import { ImportantMail } from '@/components/mail/mail-box'
import { FocusCard } from '@/components/focus/focus-card'
import { SpotifyPlayer } from '@/components/spotify/spotify-player'

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-3.5">
      <DashboardHero />
      {/* Larger screens show the player in the sidebar. */}
      <SpotifyPlayer className="lg:hidden" />
      {gamePages.enabled && <DashboardGameCard />}
      <div className="grid grid-cols-1 items-start gap-3.5 lg:grid-cols-12">
        <div className="contents lg:col-span-7 lg:grid lg:gap-3.5">
          <TodaysSchedule />
          <TasksToday />
        </div>
        <div className="contents lg:col-span-5 lg:grid lg:gap-3.5">
          <WeekCalendar className="order-first" />
          <ImportantMail />
          <FocusCard />
          <WeeklyOverview />
          <UpcomingDeadlines />
        </div>
      </div>
    </div>
  )
}
