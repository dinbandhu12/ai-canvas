'use client'

import { NodeStatus } from '@/types/nodes'

interface BadgeProps { status: NodeStatus }

const statusConfig: Record<NodeStatus, { bg: string; color: string; label: string; pulse?: boolean }> = {
  idle:       { bg: 'var(--badge-idle-bg)',       color: 'var(--badge-idle-text)',   label: 'idle' },
  generating: { bg: 'var(--badge-generating-bg)', color: 'var(--warning)',           label: 'generating', pulse: true },
  done:       { bg: 'var(--badge-done-bg)',        color: 'var(--success)',           label: 'done' },
  error:      { bg: 'var(--badge-error-bg)',       color: 'var(--error)',             label: 'error' },
}

export function Badge({ status }: BadgeProps) {
  const cfg = statusConfig[status]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        background: cfg.bg,
        color: cfg.color,
        fontSize: '11px',
        fontFamily: 'var(--font-geist-mono), monospace',
        fontWeight: 500,
        padding: '2px 7px',
        borderRadius: '20px',
        letterSpacing: '0.02em',
        lineHeight: 1,
      }}
    >
      {cfg.pulse && <span className="pulse-dot" />}
      {cfg.label}
    </span>
  )
}
