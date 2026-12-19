import gamePages from '@/lib/game-pages.json'
import { DashboardGameCard } from '@/components/game/dashboard-game-card'
import { DashboardHero } from '@/components/dashboard/dashboard-hero'
import { TasksToday } from '@/components/dashboard/tasks-today'
import { TodaysSchedule } from '@/components/dashboard/todays-schedule'
import { UpcomingDeadlines } from '@/components/dashboard/upcoming-deadlines'
import { WeekCalendar } from '@/components/dashboard/week-calendar'
import { WeeklyOverview } from '@/components/dashboard/weekly-overview'
import { SpotifyPlayer } from '@/components/spotify/spotify-player'

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-5">
      <DashboardHero />
      {/* Larger screens show the player in the sidebar. */}
      <SpotifyPlayer className="lg:hidden" />
      {gamePages.enabled && <DashboardGameCard />}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <WeekCalendar className="lg:col-span-5 lg:col-start-8 lg:row-start-1" />
        <TodaysSchedule className="lg:col-span-7 lg:col-start-1 lg:row-span-2 lg:row-start-1" />
        <TasksToday className="lg:col-span-7 lg:col-start-1 lg:row-start-3" />
        <UpcomingDeadlines className="lg:col-span-5 lg:col-start-8 lg:row-start-3" />
        <WeeklyOverview className="lg:col-span-5 lg:col-start-8 lg:row-start-2" />
      </div>
    </div>
  )
}
