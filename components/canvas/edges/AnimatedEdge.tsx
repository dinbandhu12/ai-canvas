'use client'

import { EdgeProps, getBezierPath } from '@xyflow/react'
import { useState } from 'react'

export function AnimatedEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  selected,
}: EdgeProps) {
  const [hovered, setHovered] = useState(false)

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  })

  const strokeWidth = hovered || selected ? 2 : 1.5
  const glowStrength = hovered || selected ? '0 0 6px rgba(37,99,235,0.6)' : '0 0 4px rgba(37,99,235,0.3)'

  return (
    <>
      {/* Invisible wider path for easier hover */}
      <path
        d={edgePath}
        stroke="transparent"
        strokeWidth={20}
        fill="none"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ cursor: 'pointer' }}
      />
      <path
        d={edgePath}
        className="animated-edge"
        stroke="var(--accent)"
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray="6 3"
        style={{
          filter: `drop-shadow(${glowStrength})`,
          transition: 'stroke-width 150ms ease',
          pointerEvents: 'none',
        }}
      />
      {label && (
        <foreignObject
          x={labelX - 30}
          y={labelY - 12}
          width={60}
          height={24}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-default)',
              borderRadius: '4px',
              color: 'var(--text-secondary)',
              fontSize: '11px',
              padding: '2px 6px',
              textAlign: 'center',
              fontFamily: 'var(--font-geist-mono), monospace',
              whiteSpace: 'nowrap',
            }}
          >
            {label}
          </div>
        </foreignObject>
      )}
    </>
  )
}
