'use client'

import { useState, useEffect } from 'react'
import { useCanvasStore } from '@/store/canvasStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Project } from '@/types/nodes'
import { supabase } from '@/lib/supabase'

const NODE_TYPES = [
  { type: 'imageNode',  icon: '◈', label: 'Image Node',  description: 'Generate images from prompts' },
  { type: 'videoNode',  icon: '▶', label: 'Video Node',  description: 'Animate with Veo 3.1' },
  { type: 'voiceNode',  icon: '♪', label: 'Voice Node',  description: 'Text-to-speech with Gemini TTS' },
  { type: 'scriptNode', icon: '✦', label: 'Script Node', description: 'Generate story scripts' },
  { type: 'exportNode', icon: '⬡', label: 'Export Node', description: 'Stitch and export final video' },
]

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontFamily: 'var(--font-geist-mono), monospace',
      fontSize: '10px',
      color: 'var(--text-muted)',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      padding: '12px 16px 6px',
    }}>
      {children}
    </div>
  )
}

export function Sidebar() {
  const { nodes, edges, projects, currentProjectId, addNode,
          createProject, deleteProject, setCurrentProject, setProjects } = useCanvasStore()
  const [newProjectName, setNewProjectName] = useState('')
  const [showNewProject, setShowNewProject] = useState(false)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    async function loadProjects() {
      try {
        const { data } = await supabase
          .from('projects')
          .select('*')
          .order('created_at', { ascending: false })
        if (data) {
          setProjects(data as Project[])
          if (data.length > 0 && !currentProjectId) {
            setCurrentProject(data[0].id)
          }
        }
      } catch {
        // Supabase not configured yet
      }
    }
    loadProjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return
    setCreating(true)
    const project = await createProject(newProjectName.trim())
    if (project) {
      setCurrentProject(project.id)
      setNewProjectName('')
      setShowNewProject(false)
    }
    setCreating(false)
  }

  const handleAddNode = (type: string) => {
    if (!currentProjectId) {
      alert('Please select or create a project first')
      return
    }
    addNode(type)
  }

  return (
    <div style={{
      width: '260px',
      background: 'var(--bg-sidebar)',
      borderRight: '1px solid var(--divider)',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
      flexShrink: 0,
    }}>
      {/* Projects */}
      <div style={{ borderBottom: '1px solid var(--divider)' }}>
        <SectionLabel>Projects</SectionLabel>
        <div style={{ padding: '0 8px 8px' }}>
          {projects.length === 0 && (
            <div style={{ padding: '8px', color: 'var(--text-muted)', fontSize: '12px' }}>
              No projects yet
            </div>
          )}

          {projects.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              active={currentProjectId === project.id}
              onSelect={() => setCurrentProject(project.id)}
              onDelete={() => { if (confirm(`Delete "${project.name}"?`)) deleteProject(project.id) }}
            />
          ))}

          {showNewProject ? (
            <div style={{ padding: '4px 0', display: 'flex', gap: '4px' }}>
              <Input
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Project name"
                onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
                autoFocus
                style={{ height: '28px', fontSize: '12px' }}
              />
              <Button size="sm" variant="primary" onClick={handleCreateProject} loading={creating}>+</Button>
              <Button size="sm" variant="ghost" onClick={() => setShowNewProject(false)}>×</Button>
            </div>
          ) : (
            <NewProjectButton onClick={() => setShowNewProject(true)} />
          )}
        </div>
      </div>

      {/* Add Node */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        <SectionLabel>Add Node</SectionLabel>
        <div style={{ padding: '0 8px 8px' }}>
          {NODE_TYPES.map((node) => (
            <NodeTypeButton key={node.type} {...node} onClick={() => handleAddNode(node.type)} />
          ))}
        </div>
      </div>

      {/* Canvas info */}
      <div style={{ borderTop: '1px solid var(--divider)', padding: '8px' }}>
        <SectionLabel>Canvas</SectionLabel>
        <div style={{
          display: 'flex', gap: '12px', padding: '4px 8px',
          color: 'var(--text-muted)', fontSize: '11px',
          fontFamily: 'var(--font-geist-mono), monospace',
        }}>
          <span>{nodes.length} nodes</span>
          <span>{edges.length} edges</span>
        </div>
        <div style={{ padding: '4px 8px' }}>
          <Button variant="destructive" size="sm" fullWidth onClick={() => {
            if (confirm('Clear all nodes and edges from canvas?')) {
              useCanvasStore.getState().setNodes([])
              useCanvasStore.getState().setEdges([])
            }
          }}>
            Clear Canvas
          </Button>
        </div>
      </div>
    </div>
  )
}

function ProjectRow({ project, active, onSelect, onDelete }: {
  project: Project; active: boolean; onSelect: () => void; onDelete: () => void
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <div
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        height: '36px', padding: '0 8px', borderRadius: '6px',
        cursor: 'pointer',
        background: active ? 'var(--bg-elevated)' : hovered ? 'var(--bg-surface)' : 'transparent',
        transition: 'background 150ms ease',
      }}
    >
      <span style={{
        width: 6, height: 6, borderRadius: '50%', flexShrink: 0,
        background: active ? 'var(--accent)' : 'transparent',
        border: active ? 'none' : '1px solid var(--border-hover)',
        transition: 'all 150ms ease',
      }} />
      <span style={{
        fontSize: '13px',
        color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
        flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>
        {project.name}
      </span>
      {hovered && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete() }}
          style={{
            background: 'none', border: 'none',
            color: 'var(--text-muted)', cursor: 'pointer',
            fontSize: '14px', padding: '0 2px', lineHeight: 1,
          }}
        >×</button>
      )}
    </div>
  )
}

function NewProjectButton({ onClick }: { onClick: () => void }) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: '100%', height: '32px',
        background: 'transparent',
        border: `1px dashed ${hovered ? 'var(--border-hover)' : 'var(--border-default)'}`,
        borderRadius: '6px',
        color: hovered ? 'var(--text-secondary)' : 'var(--text-muted)',
        fontSize: '12px', cursor: 'pointer',
        transition: 'all 150ms ease', marginTop: '4px',
      }}
    >
      + New Project
    </button>
  )
}

function NodeTypeButton({ icon, label, description, onClick }: {
  icon: string; label: string; description: string; onClick: () => void
}) {
  const [hovered, setHovered] = useState(false)
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: '100%', background: 'transparent',
        border: `1px solid ${hovered ? 'var(--border-default)' : 'transparent'}`,
        borderRadius: '6px', padding: '6px 8px', cursor: 'pointer',
        textAlign: 'left', transition: 'all 150ms ease', marginBottom: '2px',
        backgroundColor: hovered ? 'var(--bg-surface)' : 'transparent',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
        <span style={{
          fontFamily: 'var(--font-geist-mono), monospace',
          fontSize: '12px', color: 'var(--text-secondary)', width: '16px', flexShrink: 0,
        }}>{icon}</span>
        <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: 500 }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', paddingLeft: '24px' }}>
        {description}
      </div>
    </button>
  )
}
