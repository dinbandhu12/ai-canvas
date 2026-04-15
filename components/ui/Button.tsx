'use client'

import { ButtonHTMLAttributes, forwardRef } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive'
  size?: 'sm' | 'md'
  loading?: boolean
  fullWidth?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'secondary', size = 'md', loading = false, fullWidth = false,
     children, disabled, className = '', style, ...props }, ref) => {

    const base: React.CSSProperties = {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '6px',
      fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
      fontWeight: 500,
      fontSize: size === 'sm' ? '12px' : '13px',
      height: size === 'sm' ? '28px' : '32px',
      padding: size === 'sm' ? '0 10px' : '0 12px',
      borderRadius: '7px',
      border: '1px solid',
      cursor: disabled || loading ? 'not-allowed' : 'pointer',
      opacity: disabled || loading ? 0.5 : 1,
      transition: 'all 150ms ease',
      whiteSpace: 'nowrap',
      width: fullWidth ? '100%' : undefined,
      userSelect: 'none',
    }

    const variants: Record<string, React.CSSProperties> = {
      primary: {
        background: 'var(--accent)',
        borderColor: 'var(--accent)',
        color: '#ffffff',
      },
      secondary: {
        background: 'transparent',
        borderColor: 'var(--border-default)',
        color: 'var(--text-secondary)',
      },
      ghost: {
        background: 'transparent',
        borderColor: 'var(--border-default)',
        color: 'var(--text-secondary)',
      },
      destructive: {
        background: 'transparent',
        borderColor: 'var(--tint-error-border)',
        color: 'var(--error)',
      },
    }

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        style={{ ...base, ...variants[variant], ...style }}
        className={`btn-${variant} ${className}`}
        {...props}
      >
        {loading && <span className="spinner" style={{ width: 14, height: 14 }} />}
        {children}
      </button>
    )
  }
)
Button.displayName = 'Button'
