'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/** A range input that reports its value once, on release, instead of on every step of a drag. */
export function CommitSlider({ label, value, max, text, disabled, className, onCommit }: {
  label: string
  value: number
  max: number
  text: (value: number) => string
  disabled?: boolean
  className?: string
  onCommit: (value: number) => Promise<void>
}) {
  const input = useRef<HTMLInputElement>(null)
  const commit = useRef(onCommit)
  const [draft, setDraft] = useState<number | null>(null)

  useEffect(() => { commit.current = onCommit })
  useEffect(() => {
    const element = input.current!
    // React's onChange follows every step; the native change event fires on release.
    const release = async () => {
      await commit.current(element.valueAsNumber)
      setDraft(null)
    }
    element.addEventListener('change', release)
    return () => element.removeEventListener('change', release)
  }, [])

  const shown = draft ?? value
  return (
    <input
      ref={input}
      type="range"
      aria-label={label}
      aria-valuetext={text(shown)}
      min={0}
      max={max}
      value={shown}
      disabled={disabled}
      onChange={(event) => setDraft(event.currentTarget.valueAsNumber)}
      className={cn('block h-5 w-full min-w-0 cursor-pointer accent-primary disabled:cursor-default disabled:opacity-50', className)}
    />
  )
}
