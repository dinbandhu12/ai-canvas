'use client'

import { memo, useCallback, useMemo } from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { ExportNodeData } from '@/types/nodes'
import { useCanvasStore } from '@/store/canvasStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

function ExportNode({ id, data }: NodeProps) {
  const nodeData = data as unknown as ExportNodeData
  const { updateNodeData, edges, nodes } = useCanvasStore()

  const connectedVideoEdges = useMemo(() =>
    edges.filter((e) => e.target === id && e.targetHandle === 'videos'), [edges, id])

  const connectedAudioEdge = useMemo(() =>
    edges.find((e) => e.target === id && e.targetHandle === 'audio'), [edges, id])

  const connectedVideoUrls = useMemo(() =>
    connectedVideoEdges
      .map((e) => (nodes.find((n) => n.id === e.source)?.data as Record<string, unknown>)?.outputVideoUrl as string | undefined)
      .filter(Boolean) as string[],
    [connectedVideoEdges, nodes])

  const connectedAudioUrl = useMemo(() => {
    if (!connectedAudioEdge) return undefined
    return (nodes.find((n) => n.id === connectedAudioEdge.source)?.data as Record<string, unknown>)?.outputAudioUrl as string | undefined
  }, [connectedAudioEdge, nodes])

  const handleExport = useCallback(async () => {
    const videoUrls = connectedVideoUrls.length > 0 ? connectedVideoUrls : nodeData.videoUrls
    if (videoUrls.length === 0) return
    updateNodeData(id, { status: 'generating', error: undefined, progress: 0 })
    try {
      const res = await fetch('/api/export', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrls, audioUrl: connectedAudioUrl || nodeData.audioUrl }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        updateNodeData(id, { status: 'error', error: json.error || 'Export failed' }); return
      }
      updateNodeData(id, { status: 'done', outputMp4Url: json.exportUrl, progress: 100 })
    } catch {
      updateNodeData(id, { status: 'error', error: 'Export failed' })
    }
  }, [id, nodeData, connectedVideoUrls, connectedAudioUrl, updateNodeData])

  const isGenerating = nodeData.status === 'generating'
  const clipCount = connectedVideoEdges.length || nodeData.videoUrls.length
  const hasAudio = !!(connectedAudioUrl || nodeData.audioUrl)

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
          <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '13px', color: 'var(--text-secondary)' }}>⬡</span>
          <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>Export Node</span>
        </div>
        <Badge status={nodeData.status} />
      </div>

      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {[
            { label: 'Connected clips', value: String(clipCount), highlight: clipCount > 0 },
            { label: 'Audio', value: hasAudio ? 'attached' : 'none', highlight: hasAudio },
          ].map(({ label, value, highlight }) => (
            <div key={label} style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{label}</span>
              <span style={{ fontSize: '12px', color: highlight ? (label === 'Audio' ? 'var(--success)' : 'var(--text-primary)') : 'var(--text-muted)', fontFamily: 'var(--font-geist-mono), monospace' }}>
                {value}
              </span>
            </div>
          ))}
        </div>

        {clipCount === 0 && (
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', padding: '6px', background: 'var(--bg-input)', borderRadius: '5px', textAlign: 'center' }}>
            Connect VideoNodes to the input handles
          </div>
        )}

        {nodeData.error && (
          <div style={{ fontSize: '11px', color: 'var(--error)', padding: '4px 8px', background: 'var(--tint-error-bg)', border: '1px solid var(--tint-error-border)', borderRadius: '5px' }}>
            {nodeData.error}
          </div>
        )}

        <Button variant="primary" fullWidth loading={isGenerating} onClick={handleExport} disabled={clipCount === 0}>
          {isGenerating ? 'Stitching...' : 'Stitch & Export ▶'}
        </Button>

        {isGenerating && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '11px', color: 'var(--warning)' }}>Stitching videos...</span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-geist-mono), monospace' }}>
                {nodeData.progress ?? 0}%
              </span>
            </div>
            <div style={{ height: '3px', background: 'var(--border-default)', borderRadius: '2px', overflow: 'hidden' }}>
              <div className="shimmer" style={{ height: '100%', borderRadius: '2px', width: '60%' }} />
            </div>
          </div>
        )}

        {nodeData.status === 'done' && nodeData.outputMp4Url && (
          <a href={nodeData.outputMp4Url} download="ai-canvas-export.mp4" style={{ textDecoration: 'none' }}>
            <Button variant="primary" fullWidth>⬇ Download MP4</Button>
          </a>
        )}
      </div>

      <Handle type="target" position={Position.Left} id="videos" style={{ top: '40%' }} title="Video inputs" />
      <Handle type="target" position={Position.Left} id="audio"  style={{ top: '70%' }} title="Audio input" />
    </div>
  )
}

export default memo(ExportNode)
