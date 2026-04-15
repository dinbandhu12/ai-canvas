'use client'

import { InputHTMLAttributes, forwardRef } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement>

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', style, ...props }, ref) => (
    <input
      ref={ref}
      style={{
        background: 'var(--bg-input)',
        border: '1px solid var(--border-default)',
        borderRadius: '7px',
        color: 'var(--text-primary)',
        fontSize: '13px',
        fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
        padding: '0 10px',
        height: '32px',
        width: '100%',
        transition: 'border-color 150ms ease',
        outline: 'none',
        ...style,
      }}
      className={className}
      onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--border-focus)'; props.onFocus?.(e) }}
      onBlur={(e)  => { e.currentTarget.style.borderColor = 'var(--border-default)'; props.onBlur?.(e) }}
      {...props}
    />
  )
)
Input.displayName = 'Input'
