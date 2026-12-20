'use client'

import { createContext, useCallback, useContext, useMemo, useState, useEffect } from 'react'
import useSWR from 'swr'
import { PLANNER_CATEGORIES } from '@/lib/planner/categories'
import { toISODate } from '@/lib/planner/date'
import { periodOf } from '@/lib/planner/music'
import { createMockPlannerData } from '@/lib/planner/mock-data'
import { mockPlannerRepository, type PlannerRepository } from '@/lib/planner/repository'
import type {
  Category,
  DailyEntry,
  NewPlannerEvent,
  NewPlannerTask,
  PlannerData,
  PlannerEvent,
  PlannerTask,
  Preferences,
} from '@/lib/planner/types'

interface PlannerContextValue {
  isLoading: boolean
  error: unknown
  today: string
  selectedDate: string
  setSelectedDate: (iso: string) => void
  preferences: Preferences
  categories: Category[]
  events: PlannerEvent[]
  tasks: PlannerTask[]
  updateDay: (date: string, patch: Partial<DailyEntry>) => void
  updatePreferences: (patch: Partial<Preferences>) => Promise<void>
  addEvent: (input: NewPlannerEvent) => Promise<void>
  updateEvent: (event: PlannerEvent) => Promise<void>
  deleteEvent: (id: string) => Promise<void>
  addTask: (input: NewPlannerTask) => Promise<void>
  toggleTask: (id: string) => Promise<void>
  updateTask: (task: PlannerTask) => Promise<void>
  deleteTask: (id: string) => Promise<void>
  clearAll: () => void
  resetDemo: () => void
}

const PlannerContext = createContext<PlannerContextValue | null>(null)

const DEFAULT_PREFERENCES: Preferences = { name: 'Alex' }
const PLANNER_KEY = 'planner-data'

export function PlannerProvider({
  children,
  repository = mockPlannerRepository,
}: {
  children: React.ReactNode
  repository?: PlannerRepository
}) {
  const { data, error, isLoading, mutate } = useSWR<PlannerData>(
    PLANNER_KEY,
    () => repository.load(),
    { revalidateOnFocus: false, revalidateOnReconnect: false, revalidateIfStale: false },
  )

  useEffect(() => {
    if (data) void repository.save(data).catch((e) => console.error('Could not save planner', e))
  }, [data, repository])

  const [today] = useState(() => toISODate(new Date()))
  const [selectedDate, setSelectedDate] = useState(today)

  const update = useCallback(
    (fn: (current: PlannerData) => PlannerData) =>
      mutate((current) => (current ? fn(current) : current), { revalidate: false }),
    [mutate],
  )

  const preferences = data?.preferences ?? DEFAULT_PREFERENCES

  useEffect(() => {
    const root = document.documentElement
    const theme = preferences.theme ?? 'forest'
    const tint = document.querySelector('meta[name="theme-color"]')
    const refresh = () => {
      const period = periodOf(preferences.appearance)
      root.dataset.surface = preferences.surface ?? 'solid'
      root.dataset.style = preferences.appStyle ?? 'cozy'
      root.dataset.theme = theme
      root.dataset.period = period
      root.classList.toggle('dark', period === 'night')
      const base = '/images/periods/' + theme + '-' + period
      for (const part of ['scene', 'sidebar', 'calendar', 'activities', 'greeting']) {
        const suffix = part === 'scene' ? '' : '-' + part
        root.style.setProperty('--art-' + part, 'url("' + base + suffix + '.webp")')
      }
      tint?.setAttribute('content', getComputedStyle(root).getPropertyValue('--sidebar').trim())
    }
    refresh()
    const timer = window.setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
      root.classList.remove('dark')
      delete root.dataset.surface
      delete root.dataset.style
      delete root.dataset.theme
      delete root.dataset.period
    }
  }, [preferences.theme, preferences.appearance, preferences.appStyle, preferences.surface])

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--glass-opacity', (preferences.glassOpacity ?? 75) + '%')
    return () => { root.style.removeProperty('--glass-opacity') }
  }, [preferences.glassOpacity])

  const updatePreferences = useCallback(
    async (patch: Partial<Preferences>) => {
      await mutate(async current => {
        if (!current) throw Error('Planner has not loaded')
        const next = { ...current, preferences: { ...current.preferences, ...patch } }
        await repository.save(next)
        return next
      }, { revalidate: false })
    },
    [mutate, repository],
  )

  const value = useMemo<PlannerContextValue>(() => {
    const events = [...(data?.events ?? [])]
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
    const tasks = [...(data?.tasks ?? [])]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))

    return {
      isLoading: isLoading || (!data && !error),
      error,
      today,
      selectedDate,
      setSelectedDate,
      preferences,
      categories: PLANNER_CATEGORIES,
      events,
      tasks,
      updateDay: (date, patch) => void update(d => ({
        ...d, preferences: { ...d.preferences, days: {
          ...d.preferences.days, [date]: { ...d.preferences.days?.[date], ...patch }
        } }
      })),
      updatePreferences,
      addEvent: async (input) => {
        const created = await repository.createEvent(input)
        await update((d) => ({ ...d, events: [...d.events, created] }))
      },
      updateEvent: async (event) => {
        await update((d) => ({
          ...d,
          events: d.events.map((e) => (e.id === event.id ? event : e)),
        }))
        await repository.updateEvent(event)
      },
      deleteEvent: async (id) => {
        await update((d) => ({ ...d, events: d.events.filter((e) => e.id !== id) }))
        await repository.deleteEvent(id)
      },
      addTask: async (input) => {
        const created = await repository.createTask(input)
        await update((d) => ({ ...d, tasks: [...d.tasks, created] }))
      },
      updateTask: async (task) => {
        await update((d) => ({ ...d, tasks: d.tasks.map((t) => t.id === task.id ? task : t) }))
        await repository.updateTask(task)
      },
      toggleTask: async (id) => {
        let changed: PlannerTask | undefined
        await update((d) => ({
          ...d,
          tasks: d.tasks.map((t) => {
            if (t.id !== id) return t
            changed = { ...t, completed: !t.completed }
            return changed
          }),
        }))
        if (changed) await repository.updateTask(changed)
      },
      deleteTask: async (id) => {
        await update((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }))
        await repository.deleteTask(id)
      },
      clearAll: () => void update((d) => ({ ...d, events: [], tasks: [] })),
      resetDemo: () => {
        const fresh = createMockPlannerData()
        void update((d) => ({ ...fresh, preferences: d.preferences }))
      },
    }
  }, [data, error, isLoading, preferences, repository, selectedDate, today, update, updatePreferences])

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
}

export function usePlanner() {
  const ctx = useContext(PlannerContext)
  if (!ctx) throw new Error('usePlanner must be used within a PlannerProvider')
  return ctx
}
