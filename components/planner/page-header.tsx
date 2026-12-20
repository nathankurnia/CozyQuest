import { Leaf, type LucideIcon } from 'lucide-react'

export function PageHeader({
  title,
  description,
  action,
  icon: Icon = Leaf,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  icon?: LucideIcon
}) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="flex items-center gap-2.5 font-display text-3xl font-semibold tracking-tight text-[#2c3a2c] text-balance sm:text-4xl">
          <Icon className="size-7 shrink-0 text-primary" aria-hidden="true" />
          {title}
        </h1>
        {description && <p className="mt-1 text-base font-medium text-muted-foreground text-pretty">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </header>
  )
}
