'use client'

import { useState, useRef, useEffect } from 'react'
import { useCanvasStore } from '@/store/canvasStore'
import { Button } from '@/components/ui/Button'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 5) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  return `${Math.floor(minutes / 60)}h ago`
}

export function TopBar() {
  const { projects, currentProjectId, lastSaved, isSaving, saveCanvas } = useCanvasStore()
  const currentProject = projects.find((p) => p.id === currentProjectId)
  const [projectName, setProjectName] = useState(currentProject?.name ?? 'Untitled Project')
  const [editing, setEditing] = useState(false)
  const [timeAgo, setTimeAgo] = useState<string>('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (currentProject) setProjectName(currentProject.name)
  }, [currentProject])

  useEffect(() => {
    if (!lastSaved) return
    const update = () => setTimeAgo(formatTimeAgo(lastSaved))
    update()
    const interval = setInterval(update, 5000)
    return () => clearInterval(interval)
  }, [lastSaved])

  const handleProjectNameSubmit = () => setEditing(false)

  return (
    <div
      style={{
        height: '48px',
        background: 'var(--bg-sidebar)',
        borderBottom: '1px solid var(--divider)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 16px',
        gap: '8px',
        flexShrink: 0,
        zIndex: 50,
      }}
    >
      {/* Left: App name + project */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1 }}>
        <span
          style={{
            fontFamily: 'var(--font-geist-mono), monospace',
            fontSize: '13px',
            color: 'var(--text-primary)',
            fontWeight: 600,
            letterSpacing: '-0.02em',
          }}
        >
          ai-canvas
        </span>
        {currentProjectId && (
          <>
            <span style={{ color: 'var(--border-hover)', fontSize: '14px' }}>/</span>
            {editing ? (
              <input
                ref={inputRef}
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                onBlur={handleProjectNameSubmit}
                onKeyDown={(e) => e.key === 'Enter' && handleProjectNameSubmit()}
                style={{
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid var(--accent)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  fontFamily: 'var(--font-geist-mono), monospace',
                  outline: 'none',
                  padding: '0 2px',
                  minWidth: '80px',
                }}
                autoFocus
              />
            ) : (
              <span
                style={{
                  fontFamily: 'var(--font-geist-mono), monospace',
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  cursor: 'text',
                }}
                onClick={() => setEditing(true)}
              >
                {projectName}
              </span>
            )}
          </>
        )}
      </div>

      {/* Center: empty */}
      <div style={{ flex: 1 }} />

      {/* Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span
          style={{
            fontSize: '12px',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-geist-mono), monospace',
            minWidth: '100px',
            textAlign: 'right',
          }}
        >
          {isSaving ? (
            <span style={{ color: 'var(--warning)' }}>Saving...</span>
          ) : lastSaved ? (
            `Saved ${timeAgo}`
          ) : currentProjectId ? (
            'Unsaved'
          ) : null}
        </span>

        <Button variant="ghost" size="sm" onClick={() => saveCanvas()}>
          Save
        </Button>

        {/* Theme toggle — right next to Save */}
        <ThemeToggle />

        <button
          style={{
            width: 32,
            height: 32,
            background: 'transparent',
            border: '1px solid var(--border-default)',
            borderRadius: '7px',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            transition: 'all 150ms ease',
          }}
          title="More options"
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-hover)'
            e.currentTarget.style.color = 'var(--text-primary)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-default)'
            e.currentTarget.style.color = 'var(--text-secondary)'
          }}
        >
          ···
        </button>

        <Button variant="primary" size="sm">
          Export
        </Button>
      </div>
    </div>
  )
}
