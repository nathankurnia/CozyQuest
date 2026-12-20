import { Leaf, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function PlannerCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
  headingId,
  icon: Icon = Leaf,
}: {
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
  headingId?: string
  icon?: LucideIcon
}) {
  const id = headingId ?? `card-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'journal-panel paper relative flex flex-col rounded-2xl border border-[#e0d4b8] bg-card p-4 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset,0_6px_18px_-10px_rgba(60,70,40,0.25)] sm:p-5',
        className,
      )}
    >
      <header className="mb-3.5 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-[#dfe6cf] text-primary"
          >
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 id={id} className="font-display text-lg font-semibold tracking-tight text-foreground">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      <div className={cn('flex-1', bodyClassName)}>{children}</div>
    </section>
  )
}
