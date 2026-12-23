'use client'

import { createContext, useCallback, useContext, useMemo, useState, useEffect } from 'react'
import useSWR from 'swr'
import { useNow } from './use-now'
import { PLANNER_CATEGORIES, findCategory } from '@/lib/planner/categories'
import { addDays } from '@/lib/planner/date'
import { periodOf } from '@/lib/planner/music'
import { createId, createMockPlannerData } from '@/lib/planner/mock-data'
import { FIRST_YEAR, YEARS_AHEAD, expandEvents, toggleTask } from '@/lib/planner/repeat'
import { mockPlannerRepository, type PlannerRepository } from '@/lib/planner/repository'
import type {
  Category,
  CategoryId,
  DailyEntry,
  FocusEntry,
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
  getCategory: (id: CategoryId) => Category
  /** Creates a category, or changes the one with this id. Returns its id. */
  saveCategory: (category: Omit<Category, 'id'> & { id?: CategoryId }) => Promise<CategoryId>
  /** Deletes one of the user's categories and moves what used it to Personal. */
  deleteCategory: (id: CategoryId) => Promise<void>
  /** Sorted by date, with one entry for each date of a repeating event. */
  events: PlannerEvent[]
  /** The event as saved: for one date of a repeating event, the whole series. */
  savedEvent: (event: PlannerEvent) => PlannerEvent
  tasks: PlannerTask[]
  updateDay: (date: string, patch: Partial<DailyEntry>) => void
  updatePreferences: (patch: Partial<Preferences>) => Promise<void>
  /** Adds focused time to the history, once for each entry. */
  recordFocus: (entry: FocusEntry) => void
  addEvent: (input: NewPlannerEvent) => Promise<void>
  updateEvent: (event: PlannerEvent) => Promise<void>
  deleteEvent: (event: PlannerEvent, dates?: 'one' | 'later' | 'all') => Promise<void>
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
const FOCUS_LOG_SIZE = 2000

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

  const { date: today } = useNow()
  // Without a choice, the selected date follows today past midnight.
  const [pickedDate, setPickedDate] = useState<string | null>(null)
  const selectedDate = pickedDate ?? today
  const setSelectedDate = useCallback((date: string) => setPickedDate(date === today ? null : date), [today])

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

  const recordFocus = useCallback((entry: FocusEntry) => void update((d) => {
    const log = d.preferences.focusLog ?? []
    return log.some((e) => e.id === entry.id) ? d
      : { ...d, preferences: { ...d.preferences, focusLog: [...log, entry].slice(-FOCUS_LOG_SIZE) } }
  }), [update])

  const value = useMemo<PlannerContextValue>(() => {
    const lastYear = Math.max(Number(today.slice(0, 4)) + YEARS_AHEAD, Number(selectedDate.slice(0, 4)) + 1)
    const categories = [...PLANNER_CATEGORIES, ...(preferences.categories ?? [])]
    const events = expandEvents(data?.events ?? [], `${FIRST_YEAR}-01-01`, `${lastYear}-12-31`)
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
      categories,
      getCategory: (id) => findCategory(categories, id),
      saveCategory: async ({ id = createId('cat'), label, tone }) => {
        await update((d) => {
          const own = d.preferences.categories ?? []
          const category = { id, label, tone }
          return { ...d, preferences: { ...d.preferences, categories: own.some((c) => c.id === id)
            ? own.map((c) => (c.id === id ? category : c)) : [...own, category] } }
        })
        return id
      },
      deleteCategory: async (id) => {
        const move = <T extends { categoryId: CategoryId }>(item: T) => item.categoryId === id ? { ...item, categoryId: 'personal' } : item
        await update((d) => {
          const { [id]: _, ...playlists } = d.preferences.music?.categories ?? {}
          return { ...d, events: d.events.map(move), tasks: d.tasks.map(move), preferences: { ...d.preferences,
            categories: d.preferences.categories?.filter((c) => c.id !== id),
            ...(d.preferences.music && { music: { ...d.preferences.music, categories: playlists } }) } }
        })
      },
      events,
      savedEvent: (event) => data?.events.find((e) => e.id === event.seriesId) ?? event,
      tasks,
      updateDay: (date, patch) => void update(d => ({
        ...d, preferences: { ...d.preferences, days: {
          ...d.preferences.days, [date]: { ...d.preferences.days?.[date], ...patch }
        } }
      })),
      updatePreferences,
      recordFocus,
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
      deleteEvent: async ({ id, seriesId, date }, dates = 'all') => {
        const saved = data?.events.find((e) => e.id === (seriesId ?? id))
        if (!saved) return
        const { repeat } = saved
        if (repeat && (dates === 'one' || (dates === 'later' && date > saved.date))) {
          const event = { ...saved, repeat: dates === 'one'
            ? { ...repeat, skip: [...(repeat.skip ?? []), date] }
            : { ...repeat, until: addDays(date, -1) } }
          await update((d) => ({ ...d, events: d.events.map((e) => (e.id === event.id ? event : e)) }))
          await repository.updateEvent(event)
          return
        }
        await update((d) => ({ ...d, events: d.events.filter((e) => e.id !== saved.id) }))
        await repository.deleteEvent(saved.id)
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
        const newId = createId('tsk')
        await update((d) => {
          const next = toggleTask(d.tasks, id, today, newId)
          changed = next.find((t) => t.id === id)
          return { ...d, tasks: next }
        })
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
  }, [data, error, isLoading, preferences, recordFocus, repository, selectedDate, setSelectedDate, today, update, updatePreferences])

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
}

export function usePlanner() {
  const ctx = useContext(PlannerContext)
  if (!ctx) throw new Error('usePlanner must be used within a PlannerProvider')
  return ctx
}
