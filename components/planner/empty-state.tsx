import Image from 'next/image'
import { cn } from '@/lib/utils'

export function EmptyState({
  title,
  description,
  action,
  className,
  compact = false,
}: {
  title: string
  description?: string
  action?: React.ReactNode
  className?: string
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-background/40 px-6 text-center',
        compact ? 'py-6' : 'py-10',
        className,
      )}
    >
      {!compact && (
        <Image
          src="/images/empty-sprout.png"
          alt=""
          width={88}
          height={88}
          className="mb-3 rounded-full mix-blend-multiply dark:mix-blend-normal"
        />
      )}
      <p className="font-bold text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-xs text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
