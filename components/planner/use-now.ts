'use client'

import { useEffect, useState } from 'react'
import { timeToMinutes, toISODate } from '@/lib/planner/date'

const read = () => {
  const now = new Date()
  return `${toISODate(now)} ${now.toTimeString().slice(0, 5)}`
}

/** The local date and time. Updates each minute, and at once when the app comes back into view. */
export function useNow() {
  const [now, setNow] = useState(read)
  useEffect(() => {
    const refresh = () => setNow(read())
    const timer = window.setInterval(refresh, 5000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  const [date, time] = now.split(' ')
  return { date, time, minutes: timeToMinutes(time) }
}
