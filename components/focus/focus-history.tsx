'use client'

import { ChartColumn } from 'lucide-react'
import { useGame } from '@/components/game/game-provider'
import { EmptyState } from '@/components/planner/empty-state'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { formatDate, formatDuration, formatRelativeDay } from '@/lib/planner/date'
import { focusReward, focusStats } from '@/lib/planner/focus'
import { cn } from '@/lib/utils'

export function FocusHistory() {
  const { preferences, today } = usePlanner()
  const { game } = useGame()
  const log = preferences.focusLog ?? []
  const stats = focusStats(log, today)
  const tiles = [
    { label: 'Today', value: formatDuration(stats.today) },
    { label: 'This week', value: formatDuration(stats.weekTotal) },
    { label: 'Streak', value: `${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}` },
    ...(game.enabled ? [{ label: 'Coins', value: game.coins.toLocaleString('en-US') }] : []),
  ]
  const most = Math.max(30, ...stats.week.map((d) => d.minutes))

  return (
    <PlannerCard title="Focus history" icon={ChartColumn} description="Minutes you focused. Breaks and pauses do not count.">
      <dl className={cn('grid grid-cols-2 gap-2', tiles.length > 3 ? 'sm:grid-cols-4' : 'sm:grid-cols-3')}>
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl bg-background/70 px-3 py-2.5">
            <dt className="text-xs font-bold text-muted-foreground">{tile.label}</dt>
            <dd className="text-xl font-extrabold">{tile.value}</dd>
          </div>
        ))}
      </dl>
      {!log.length ? (
        <EmptyState compact title="No focus time yet" description="Finish a focus round and it will show up here." />
      ) : (
        <>
          <figure className="mt-5">
            <figcaption className="mb-2 text-sm font-semibold">Focus time this week</figcaption>
            <ul className="flex h-36 items-stretch gap-2 border-b pt-6">
              {stats.week.map(({ date, minutes }) => (
                <li key={date} tabIndex={0} className="group relative flex flex-1 items-end justify-center rounded-t-lg outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
                  <span className="sr-only">{formatDate(date, { weekday: 'long' })}: {formatDuration(minutes)}</span>
                  <span aria-hidden="true" className="pointer-events-none absolute -top-6 z-10 hidden rounded-md bg-popover px-2 py-1 text-xs whitespace-nowrap text-popover-foreground shadow-md group-hover:block group-focus-visible:block">
                    <strong>{formatDuration(minutes)}</strong> · {formatDate(date, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                  {minutes > 0 && <div aria-hidden="true" className="w-6 max-w-full rounded-t bg-primary" style={{ height: `${Math.max(3, (minutes / most) * 100)}%` }} />}
                </li>
              ))}
            </ul>
            <div aria-hidden="true" className="mt-1.5 flex gap-2 text-center text-xs text-muted-foreground">
              {stats.week.map(({ date }) => <span key={date} className={cn('flex-1', date === today && 'font-bold text-foreground')}>{formatDate(date, { weekday: 'short' })}</span>)}
            </div>
          </figure>
          <h3 className="mt-5 mb-1 text-sm font-semibold">Recent rounds</h3>
          <ul className="divide-y">
            {log.slice(-10).reverse().map((entry) => (
              <li key={entry.id} className="flex items-baseline gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate font-semibold">{entry.label}</span>
                {game.enabled && focusReward(entry.minutes) > 0 && <span className="text-xs text-muted-foreground">+{focusReward(entry.minutes)} coins</span>}
                <span className="text-xs text-muted-foreground">
                  {formatRelativeDay(entry.date, today)}, {new Date(entry.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </span>
                <span className="w-14 text-right font-bold tabular-nums">{formatDuration(entry.minutes)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </PlannerCard>
  )
}
