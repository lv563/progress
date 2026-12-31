'use client'

import { motion } from 'framer-motion'
import { cn } from '@/lib/utils/cn'

interface GlassCardProps {
  children: React.ReactNode
  className?: string
  style?: React.CSSProperties
  variant?: 'default' | 'elevated' | 'glow' | 'violet' | 'cyan' | 'amber' | 'green'
  hoverable?: boolean
  onClick?: () => void
  animate?: boolean
}

const variants = {
  default:  'bg-card border-line',
  elevated: 'bg-card border-line',
  glow:     'bg-brand/5 border-brand/15',
  violet:   'bg-brand/5 border-brand/12',
  cyan:     'bg-fill border-line',
  amber:    'bg-fill border-line',
  green:    'bg-fill border-line',
}

export function GlassCard({ children, className, style, variant = 'default', hoverable, onClick, animate = true }: GlassCardProps) {
  const base = cn(
    'border rounded-2xl',
    variants[variant],
    hoverable && 'cursor-pointer transition-all duration-200 hover:border-line-2',
    className
  )

  if (!animate) return <div className={base} style={style} onClick={onClick}>{children}</div>

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 200, damping: 25 }}
      whileHover={hoverable ? { scale: 1.005 } : undefined}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      className={base}
      style={style}
      onClick={onClick}
    >
      {children}
    </motion.div>
  )
}
