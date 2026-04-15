'use client'

import { SelectHTMLAttributes, forwardRef } from 'react'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: { value: string; label: string }[]
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ options, className = '', style, ...props }, ref) => (
    <div style={{ position: 'relative', width: '100%' }}>
      <select
        ref={ref}
        style={{
          background: 'var(--bg-input)',
          border: '1px solid var(--border-default)',
          borderRadius: '7px',
          color: 'var(--text-primary)',
          fontSize: '13px',
          fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
          padding: '0 28px 0 10px',
          height: '32px',
          width: '100%',
          transition: 'border-color 150ms ease',
          outline: 'none',
          appearance: 'none',
          cursor: 'pointer',
          ...style,
        }}
        className={className}
        onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--border-focus)'; props.onFocus?.(e) }}
        onBlur={(e)  => { e.currentTarget.style.borderColor = 'var(--border-default)'; props.onBlur?.(e) }}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}
            style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
            {opt.label}
          </option>
        ))}
      </select>
      <span style={{
        position: 'absolute', right: '10px', top: '50%',
        transform: 'translateY(-50%)', pointerEvents: 'none',
        color: 'var(--text-muted)', fontSize: '10px',
      }}>▾</span>
    </div>
  )
)
Select.displayName = 'Select'
