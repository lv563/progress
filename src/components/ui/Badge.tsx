import { cn } from '@/lib/utils/cn'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'violet' | 'cyan' | 'amber' | 'green' | 'red' | 'orange' | 'pink' | 'outline'
  size?: 'sm' | 'md'
  className?: string
  style?: React.CSSProperties
}

const variants = {
  default: 'bg-fill-2 text-ink-2',
  violet:  'bg-brand/15 text-danger border border-brand/25',
  cyan:    'bg-fill text-muted border border-line',
  amber:   'bg-fill text-ink-2 border border-line',
  green:   'bg-fill-2 text-ink border border-line-2',
  red:     'bg-danger/20 text-danger border border-danger/30',
  orange:  'bg-brand/15 text-danger border border-brand/25',
  pink:    'bg-fill text-muted border border-line',
  outline: 'border border-line-2 text-ink-2',
}

const sizes = {
  sm: 'text-xs px-1.5 py-0.5',
  md: 'text-xs px-2 py-0.5',
}

export function Badge({ children, variant = 'default', size = 'md', className, style }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full font-medium', variants[variant], sizes[size], className)} style={style}>
      {children}
    </span>
  )
}
