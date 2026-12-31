import { cn } from '@/lib/utils/cn'
import { forwardRef, useId } from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  icon?: React.ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className, id, ...props }, ref) => {
    const autoId = useId()
    return (
      <div className="flex flex-col gap-1.5">
        {label && <label htmlFor={id ?? autoId} className="text-sm font-bold text-muted">{label}</label>}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={id ?? autoId}
            className={cn(
              'w-full h-10 rounded-xl bg-fill border border-line',
              'text-sm text-ink placeholder-muted',
              'focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand/40',
              'transition-all duration-150',
              icon ? 'pl-9 pr-3' : 'px-3',
              error && 'border-danger/50 focus:ring-danger/20',
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    )
  }
)
Input.displayName = 'Input'
