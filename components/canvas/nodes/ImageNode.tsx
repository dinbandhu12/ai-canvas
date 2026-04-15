'use client'

import { memo, useCallback, useState } from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { ImageNodeData } from '@/types/nodes'
import { useCanvasStore } from '@/store/canvasStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'

function NodeHeader({ icon, label, status }: { icon: string; label: string; status: ImageNodeData['status'] }) {
  return (
    <div style={{
      height: '40px', background: 'var(--bg-elevated)',
      borderRadius: '10px 10px 0 0',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 12px', borderBottom: '1px solid var(--border-default)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
        <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '13px', color: 'var(--text-secondary)' }}>
          {icon}
        </span>
        <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>
          {label}
        </span>
      </div>
      <Badge status={status} />
    </div>
  )
}

function ImageNode({ id, data }: NodeProps) {
  const nodeData = data as unknown as ImageNodeData
  const { updateNodeData } = useCanvasStore()
  const [localPrompt, setLocalPrompt] = useState(nodeData.prompt || '')

  const handleGenerate = useCallback(async () => {
    if (!localPrompt.trim()) return
    updateNodeData(id, { status: 'generating', error: undefined, prompt: localPrompt })
    try {
      const res = await fetch('/api/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: localPrompt, referenceImageBase64: nodeData.referenceImageBase64 }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        updateNodeData(id, { status: 'error', error: json.error || 'Generation failed' })
        return
      }
      updateNodeData(id, { status: 'done', outputImageUrl: json.imageUrl, outputImageBase64: json.imageBase64 })

      // Propagate to connected nodes
      const store = useCanvasStore.getState()
      store.edges.forEach((edge) => {
        if (edge.source !== id) return
        const target = store.nodes.find((n) => n.id === edge.target)
        if (target?.type === 'imageNode')
          store.updateNodeData(edge.target, { referenceImageBase64: json.imageBase64, referenceImageUrl: json.imageUrl })
        else if (target?.type === 'videoNode')
          store.updateNodeData(edge.target, { frame1Base64: json.imageBase64, frame1Url: json.imageUrl })
      })
    } catch {
      updateNodeData(id, { status: 'error', error: 'Network error' })
    }
  }, [id, localPrompt, nodeData.referenceImageBase64, updateNodeData])

  const isGenerating = nodeData.status === 'generating'

  return (
    <div className="node-container" style={{
      width: 280,
      background: 'var(--bg-surface)',
      border: `1px solid ${nodeData.status === 'error' ? 'var(--error)' : 'var(--border-default)'}`,
      borderRadius: '10px',
      fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
      boxShadow: nodeData.status === 'error' ? '0 0 0 3px rgba(220,38,38,0.1)' : undefined,
    }}>
      <NodeHeader icon="◈" label="Image Node" status={nodeData.status} />
      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>

        {nodeData.referenceImageBase64 && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '4px 8px',
            background: 'var(--tint-success-bg)', border: '1px solid var(--tint-success-border)',
            borderRadius: '5px', fontSize: '11px', color: 'var(--success)',
          }}>
            <span>◈</span><span>Reference image connected</span>
          </div>
        )}

        <Textarea placeholder="Describe the scene..." value={localPrompt}
          onChange={(e) => setLocalPrompt(e.target.value)} minHeight={80} disabled={isGenerating} />

        {nodeData.error && (
          <div style={{
            fontSize: '11px', color: 'var(--error)', padding: '4px 8px',
            background: 'var(--tint-error-bg)', border: '1px solid var(--tint-error-border)', borderRadius: '5px',
          }}>
            {nodeData.error}
          </div>
        )}

        <Button variant="primary" fullWidth loading={isGenerating} onClick={handleGenerate} disabled={!localPrompt.trim()}>
          {isGenerating ? 'Generating...' : 'Generate Image ▶'}
        </Button>

        {/* Preview */}
        <div style={{
          height: '160px', background: 'var(--bg-input)',
          borderRadius: '6px', border: '1px solid var(--border-default)',
          overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {isGenerating ? (
            <div className="shimmer" style={{ width: '100%', height: '100%' }} />
          ) : nodeData.outputImageUrl || nodeData.outputImageBase64 ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={nodeData.outputImageUrl || `data:image/png;base64,${nodeData.outputImageBase64}`}
              alt="Generated"
              style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'context-menu' }}
              onContextMenu={(e) => {
                e.preventDefault()
                const a = document.createElement('a')
                a.href = nodeData.outputImageUrl || `data:image/png;base64,${nodeData.outputImageBase64}`
                a.download = `image-${id}.png`
                a.click()
              }}
              title="Right-click to download"
            />
          ) : (
            <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>No image yet</span>
          )}
        </div>
      </div>

      <Handle type="target" position={Position.Left}  id="reference" style={{ top: '50%' }} title="Reference image input" />
      <Handle type="source" position={Position.Right} id="output"    style={{ top: '50%' }} title="Image output" />
    </div>
  )
}

export default memo(ImageNode)
