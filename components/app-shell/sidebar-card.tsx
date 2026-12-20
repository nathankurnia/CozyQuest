'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { BookOpen, Leaf } from 'lucide-react'
import { useNow } from '@/components/planner/use-now'
import { differenceInDays } from '@/lib/planner/date'
import verses from '@/lib/verses.json'
import { cn } from '@/lib/utils'

const MINUTE = 60_000

/** Switches between today's tip and the verse of the day, each minute or on click. */
export function SidebarCard() {
  // Even turns show the tip, odd turns a verse.
  const [turn, setTurn] = useState(0)
  // Every day brings the next verse, the same on every device. Changes at midnight.
  const { date } = useNow()
  const daily = verses[differenceInDays(date, '2025-01-01') % verses.length]
  // Restarts after a click, so each card stays for a full minute.
  useEffect(() => {
    const timer = window.setTimeout(() => setTurn(turn + 1), MINUTE)
    return () => window.clearTimeout(timer)
  }, [turn])
  const verse = turn % 2 ? daily : null
  const Icon = verse ? BookOpen : Leaf

  return (
    <div className={cn('sidebar-tip paper relative min-h-[170px] rounded-2xl border-2 border-[#d9c79f] bg-[#f3ead6] p-3 text-[#3b3322] shadow-[0_4px_0_rgba(0,0,0,0.2)]', !verse && 'pr-20')}>
      <div key={turn} className="animate-in fade-in-0 duration-500 motion-reduce:animate-none">
        <p className="flex items-center gap-1.5 font-display text-sm font-semibold">
          <Icon className="size-3.5 text-primary" aria-hidden="true" />
          {verse ? 'Verse of the day' : "Today's tip"}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#5a5038]">
          {verse ? `“${verse.text}”` : 'Plan your hardest task for the morning, when your energy is fresh.'}
        </p>
        {verse && <p className="mt-1 text-right text-xs font-bold">{verse.reference}</p>}
      </div>
      {!verse && (
        <Image
          src="/images/navbar-character.webp"
          alt=""
          width={88}
          height={210}
          className="pointer-events-none absolute right-2 bottom-0 h-32 w-auto object-contain"
        />
      )}
      <button type="button" onClick={() => setTurn(turn + 1)}
        aria-label={verse ? "Show today's tip" : 'Show a Bible verse'} title={verse ? "Show today's tip" : 'Show a Bible verse'}
        className="absolute inset-0 rounded-[14px] outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/70" />
    </div>
  )
}
