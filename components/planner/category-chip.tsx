import { TONE_STYLES } from '@/lib/planner/categories'
import type { CategoryId, Priority } from '@/lib/planner/types'
import { cn } from '@/lib/utils'
import { usePlanner } from './planner-provider'

export function CategoryDot({ categoryId, className }: { categoryId: CategoryId; className?: string }) {
  const { getCategory } = usePlanner()
  const tone = TONE_STYLES[getCategory(categoryId).tone]
  return <span aria-hidden="true" className={cn('inline-block size-2.5 shrink-0 rounded-full', tone.dot, className)} />
}

export function CategoryChip({ categoryId, className }: { categoryId: CategoryId; className?: string }) {
  const category = usePlanner().getCategory(categoryId)
  const tone = TONE_STYLES[category.tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold',
        tone.soft,
        tone.text,
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', tone.dot)} />
      {category.label}
    </span>
  )
}

const PRIORITY_STYLES: Record<Priority, string> = {
  high: 'bg-cat-clay/15 text-[#8C4632]',
  medium: 'bg-cat-sand/25 text-[#6E5626]',
  low: 'bg-cat-sage/15 text-[#4E6644]',
}

export function PriorityChip({ priority }: { priority: Priority }) {
  return (
    <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold capitalize', PRIORITY_STYLES[priority])}>
      {priority}
      <span className="sr-only"> priority</span>
    </span>
  )
}
