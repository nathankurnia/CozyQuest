'use client'

import { useHomeTransition } from '@/components/planner/use-planner-entrance'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const woodBg =
  'bg-[linear-gradient(180deg,var(--wood-light)_0%,var(--wood)_45%,var(--wood-dark)_100%)] [background-blend-mode:multiply]'

export function Logo({ className, size = 'sign' }: { className?: string; size?: 'sign' | 'compact' }) {
  const returnHome = useHomeTransition()
  if (size === 'compact') {
    return (
      <Link
        href="/"
        onNavigate={returnHome}
        className={cn(
          'brand-sign relative rounded-lg border-2 border-[var(--wood-dark)] px-3 py-1 shadow-[0_3px_0_var(--wood-dark)] outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/70',
          woodBg,
          className,
        )}
      >
        <span className="font-display text-lg font-semibold text-[#fbf1dc] [text-shadow:0_1px_0_rgba(0,0,0,0.35)]">
          CozyQuest
        </span>
      </Link>
    )
  }

  return (
    <Link
      href="/"
      onNavigate={returnHome}
      className={cn(
        'brand-sign group relative block outline-none focus-visible:[&>div]:ring-3 focus-visible:[&>div]:ring-sidebar-ring/70',
        className,
      )}
    >
      <span aria-hidden="true" className="absolute -top-2 left-8 h-4 w-1.5 rounded-full bg-[var(--wood-dark)]" />
      <span aria-hidden="true" className="absolute -top-2 right-8 h-4 w-1.5 rounded-full bg-[var(--wood-dark)]" />
      <div
        className={cn(
          'relative rounded-xl border-[3px] border-[var(--wood-dark)] px-4 pt-2 pb-2.5 text-center shadow-[0_4px_0_var(--wood-dark),0_10px_18px_-6px_rgba(0,0,0,0.45)]',
          woodBg,
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-lg border border-dashed border-[#e7c99c]/40"
        />
        <span className="block text-[11px] font-semibold tracking-wide text-[#f3dfbd]">Welcome to</span>
        <span className="block font-display text-[28px] leading-tight font-semibold text-[#fbf1dc] [text-shadow:0_2px_0_rgba(0,0,0,0.35)]">
          CozyQuest
        </span>
        <span className="block text-[11px] font-semibold tracking-wide text-[#f3dfbd]">Planner</span>
      </div>
    </Link>
  )
}
