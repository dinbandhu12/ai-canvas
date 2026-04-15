'use client'

import { memo, useCallback, useState } from 'react'
import { NodeProps } from '@xyflow/react'
import { ScriptNodeData } from '@/types/nodes'
import { useCanvasStore } from '@/store/canvasStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'

function ScriptNode({ id, data }: NodeProps) {
  const nodeData = data as unknown as ScriptNodeData
  const { updateNodeData, nodes } = useCanvasStore()
  const [localIdea, setLocalIdea] = useState(nodeData.storyIdea || '')

  const handleGenerate = useCallback(async () => {
    if (!localIdea.trim()) return
    updateNodeData(id, { status: 'generating', error: undefined, storyIdea: localIdea })
    try {
      const res = await fetch('/api/script', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storyIdea: localIdea }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        updateNodeData(id, { status: 'error', error: json.error || 'Script generation failed' }); return
      }
      updateNodeData(id, { status: 'done', generatedScript: json.script, scenes: json.scenes })
    } catch {
      updateNodeData(id, { status: 'error', error: 'Network error' })
    }
  }, [id, localIdea, updateNodeData])

  const handleCreateImageNodes = useCallback(() => {
    if (!nodeData.scenes?.length) return
    const thisNode = nodes.find((n) => n.id === id)
    if (!thisNode) return
    const startX = thisNode.position.x + 320

    const newIds: string[] = []
    nodeData.scenes.forEach((scene, index) => {
      const newId = Math.random().toString(36).substr(2, 9)
      newIds.push(newId)
      useCanvasStore.getState().setNodes((prev) => [...prev, {
        id: newId, type: 'imageNode',
        position: { x: startX + index * 300, y: thisNode.position.y },
        data: { status: 'idle' as const, prompt: scene },
      }])
    })

    // Chain edges
    setTimeout(() => {
      const newEdges = newIds.slice(0, -1).map((srcId, i) => ({
        id: `e-${srcId}-${newIds[i + 1]}`,
        source: srcId, target: newIds[i + 1],
        sourceHandle: 'output', targetHandle: 'reference',
        type: 'animatedEdge',
      }))
      useCanvasStore.getState().setEdges((prev) => [...prev, ...newEdges])
    }, 50)
  }, [id, nodeData.scenes, nodes])

  const isGenerating = nodeData.status === 'generating'

  return (
    <div className="node-container" style={{
      width: 280, background: 'var(--bg-surface)',
      border: `1px solid ${nodeData.status === 'error' ? 'var(--error)' : 'var(--border-default)'}`,
      borderRadius: '10px', fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
    }}>
      <div style={{
        height: '40px', background: 'var(--bg-elevated)', borderRadius: '10px 10px 0 0',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 12px', borderBottom: '1px solid var(--border-default)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '13px', color: 'var(--text-secondary)' }}>✦</span>
          <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>Script Node</span>
        </div>
        <Badge status={nodeData.status} />
      </div>

      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <Textarea placeholder="Enter your story idea..." value={localIdea}
          onChange={(e) => setLocalIdea(e.target.value)} minHeight={100} disabled={isGenerating} />

        {nodeData.error && (
          <div style={{ fontSize: '11px', color: 'var(--error)', padding: '4px 8px', background: 'var(--tint-error-bg)', border: '1px solid var(--tint-error-border)', borderRadius: '5px' }}>
            {nodeData.error}
          </div>
        )}

        <Button variant="primary" fullWidth loading={isGenerating} onClick={handleGenerate} disabled={!localIdea.trim()}>
          {isGenerating ? 'Generating...' : 'Generate Script ▶'}
        </Button>

        {nodeData.generatedScript && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }} />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-geist-mono), monospace' }}>Generated Script</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-default)' }} />
            </div>
            <div style={{
              maxHeight: '120px', overflowY: 'auto',
              background: 'var(--bg-input)', border: '1px solid var(--border-default)',
              borderRadius: '5px', padding: '8px',
              fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.6',
            }}>
              {nodeData.generatedScript}
            </div>
            {nodeData.scenes && (
              <div style={{ marginTop: '6px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                  {nodeData.scenes.length} scenes detected
                </div>
                <Button variant="ghost" size="sm" fullWidth onClick={handleCreateImageNodes}
                  style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}>
                  Create Image Nodes →
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default memo(ScriptNode)
