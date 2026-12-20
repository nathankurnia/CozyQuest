import type { CategoryId, PlannerEvent, PlannerTask } from './types'

export type SearchResult = { kind: 'event'; date: string; item: PlannerEvent } | { kind: 'task'; date: string; item: PlannerTask }

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Every word must match. A repeating event gives one result: its next date, or else its last one. */
export function searchPlanner(query: string, events: PlannerEvent[], tasks: PlannerTask[],
  labelOf: (id: CategoryId) => string, today: string, limit = 30): SearchResult[] {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const matches = (item: PlannerEvent | PlannerTask) => {
    const text = plain([item.title, 'location' in item ? item.location : '', item.notes, labelOf(item.categoryId)].join(' '))
    return words.every((word) => text.includes(word))
  }
  const found = new Map<string, PlannerEvent>()
  for (const event of events) {
    const key = event.seriesId ?? event.id
    const known = found.get(key)
    if ((!known || known.date < today) && matches(event)) found.set(key, event)
  }
  const results: SearchResult[] = [
    ...[...found.values()].map((item) => ({ kind: 'event' as const, date: item.date, item })),
    ...tasks.filter(matches).map((item) => ({ kind: 'task' as const, date: item.dueDate, item })),
  ]
  const past = ({ date }: SearchResult) => Number(date < today)
  return results.sort((a, b) => past(a) - past(b) || (past(a) ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date))).slice(0, limit)
}
