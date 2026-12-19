import type { Category, CategoryId, CategoryTone } from './types'

export const PLANNER_CATEGORIES: Category[] = [
  { id: 'lecture', label: 'Lectures', tone: 'forest' },
  { id: 'tutorial', label: 'Tutorials', tone: 'sage' },
  { id: 'exam', label: 'Exams', tone: 'clay' },
  { id: 'assignment', label: 'Assignments', tone: 'sand' },
  { id: 'work', label: 'Work', tone: 'forest' },
  { id: 'meeting', label: 'Meetings', tone: 'forest' },
  { id: 'shift', label: 'Shifts', tone: 'sage' },
  { id: 'project', label: 'Projects', tone: 'sand' },
  { id: 'deadline', label: 'Deadlines', tone: 'clay' },
  { id: 'personal', label: 'Personal', tone: 'peach' },
]

const ALL_CATEGORIES = new Map<CategoryId, Category>(
  PLANNER_CATEGORIES.map((c) => [c.id, c]),
)

export function getCategory(id: CategoryId): Category {
  return ALL_CATEGORIES.get(id) ?? { id, label: id, tone: 'sage' }
}

export const TONE_STYLES: Record<
  CategoryTone,
  { dot: string; soft: string; text: string; bar: string }
> = {
  forest: {
    dot: 'bg-cat-forest',
    soft: 'bg-cat-forest/10',
    text: 'text-cat-forest',
    bar: 'border-l-cat-forest',
  },
  sage: {
    dot: 'bg-cat-sage',
    soft: 'bg-cat-sage/15',
    text: 'text-[#4E6644]',
    bar: 'border-l-cat-sage',
  },
  peach: {
    dot: 'bg-cat-peach',
    soft: 'bg-cat-peach/25',
    text: 'text-[#8A4E2B]',
    bar: 'border-l-cat-peach',
  },
  sand: {
    dot: 'bg-cat-sand',
    soft: 'bg-cat-sand/25',
    text: 'text-[#6E5626]',
    bar: 'border-l-cat-sand',
  },
  clay: {
    dot: 'bg-cat-clay',
    soft: 'bg-cat-clay/15',
    text: 'text-[#8C4632]',
    bar: 'border-l-cat-clay',
  },
}
