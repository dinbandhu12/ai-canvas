'use client'

import { TextareaHTMLAttributes, forwardRef } from 'react'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  minHeight?: number
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', style, minHeight = 80, ...props }, ref) => (
    <textarea
      ref={ref}
      style={{
        background: 'var(--bg-input)',
        border: '1px solid var(--border-default)',
        borderRadius: '7px',
        color: 'var(--text-primary)',
        fontSize: '13px',
        fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
        padding: '8px 10px',
        width: '100%',
        minHeight: `${minHeight}px`,
        resize: 'vertical',
        transition: 'border-color 150ms ease',
        outline: 'none',
        lineHeight: '1.5',
        ...style,
      }}
      className={className}
      onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--border-focus)'; props.onFocus?.(e) }}
      onBlur={(e)  => { e.currentTarget.style.borderColor = 'var(--border-default)'; props.onBlur?.(e) }}
      {...props}
    />
  )
)
Textarea.displayName = 'Textarea'
