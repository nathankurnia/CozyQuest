'use client'

import { useEffect, useRef, useState } from 'react'
import { createLiveValue } from '@/lib/live-value'
import { cn } from '@/lib/utils'

/** A range input that reports its value on release. With `onDrag` it also reports values during the drag, a few each second. */
export function CommitSlider({ label, value, max, text, disabled, className, onDrag, onCommit }: {
  label: string
  value: number
  max: number
  text: (value: number) => string
  disabled?: boolean
  className?: string
  onDrag?: (value: number) => Promise<unknown>
  onCommit: (value: number) => Promise<void>
}) {
  const input = useRef<HTMLInputElement>(null)
  const commit = useRef(onCommit)
  const drag = useRef(onDrag)
  const [live] = useState(() => createLiveValue(async (value) => drag.current?.(value)))
  const [draft, setDraft] = useState<number | null>(null)

  useEffect(() => { commit.current = onCommit; drag.current = onDrag })
  useEffect(() => {
    const element = input.current!
    // React's onChange follows every step; the native change event fires on release.
    const release = async () => {
      const value = element.valueAsNumber
      await live.settle()
      await commit.current(value)
      // Unless the slider was moved again in the meantime.
      setDraft((current) => current === value ? null : current)
    }
    element.addEventListener('change', release)
    return () => {
      element.removeEventListener('change', release)
      void live.settle()
    }
  }, [live])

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
      onChange={(event) => {
        const value = event.currentTarget.valueAsNumber
        setDraft(value)
        if (onDrag) live.push(value)
      }}
      className={cn('block h-5 w-full min-w-0 cursor-pointer accent-primary disabled:cursor-default disabled:opacity-50', className)}
    />
  )
}
