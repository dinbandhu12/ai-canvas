'use client'

import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Handle, Position, NodeProps } from '@xyflow/react'
import { VideoNodeData } from '@/types/nodes'
import { useCanvasStore } from '@/store/canvasStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'

function FrameUploadButton({ label, hasImage, onUpload, disabled }: {
  label: string; hasImage: boolean; onUpload: (base64: string) => void; disabled?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      onUpload(result.split(',')[1])
    }
    reader.readAsDataURL(file)
  }
  return (
    <div>
      <input ref={inputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFile} />
      <Button variant="ghost" size="sm" fullWidth onClick={() => inputRef.current?.click()} disabled={disabled}>
        {hasImage ? `✓ ${label}` : `↑ Upload ${label}`}
      </Button>
    </div>
  )
}

function VideoNode({ id, data }: NodeProps) {
  const nodeData = data as unknown as VideoNodeData
  const { updateNodeData } = useCanvasStore()
  const [localPrompt, setLocalPrompt] = useState(nodeData.prompt || '')
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const elapsedRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [elapsed, setElapsed] = useState(0)

  const startPolling = useCallback((operationName: string) => {
    let secs = 0
    elapsedRef.current = setInterval(() => { secs++; setElapsed(secs) }, 1000)
    pollingRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/video-status?operationName=${encodeURIComponent(operationName)}`)
        const json = await res.json()
        if (json.done) {
          clearInterval(pollingRef.current!); clearInterval(elapsedRef.current!)
          updateNodeData(id, { status: 'done', outputVideoUrl: json.videoUrl, operationName: undefined, progress: 100 })
        } else if (json.progress !== undefined) {
          updateNodeData(id, { progress: json.progress })
        }
      } catch { /* continue polling */ }
    }, 5000)
  }, [id, updateNodeData])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/exhaustive-deps
    if (nodeData.operationName && nodeData.status === 'generating') startPolling(nodeData.operationName)
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current)
      if (elapsedRef.current) clearInterval(elapsedRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!localPrompt.trim() && !nodeData.frame1Base64) return
    setElapsed(0)
    updateNodeData(id, { status: 'generating', error: undefined, prompt: localPrompt, progress: 0 })
    try {
      const res = await fetch('/api/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: localPrompt, frame1Base64: nodeData.frame1Base64, frame2Base64: nodeData.frame2Base64 }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        updateNodeData(id, { status: 'error', error: json.error || 'Generation failed' }); return
      }
      updateNodeData(id, { operationName: json.operationName })
      startPolling(json.operationName)
    } catch {
      updateNodeData(id, { status: 'error', error: 'Network error' })
    }
  }, [id, localPrompt, nodeData.frame1Base64, nodeData.frame2Base64, updateNodeData, startPolling])

  const isGenerating = nodeData.status === 'generating'
  const fmt = (s: number) => `${Math.floor(s / 60)}m ${s % 60}s`

  const connectedFrame = (hasFrame: boolean, url?: string, b64?: string) =>
    hasFrame ? (
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px', padding: '6px',
        background: 'var(--tint-success-bg)', border: '1px solid var(--tint-success-border)', borderRadius: '5px',
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url || `data:image/png;base64,${b64}`} alt="frame"
          style={{ width: 32, height: 32, objectFit: 'cover', borderRadius: '3px' }} />
        <span style={{ fontSize: '11px', color: 'var(--success)' }}>Frame connected</span>
      </div>
    ) : null

  return (
    <div className="node-container" style={{
      width: 280, background: 'var(--bg-surface)',
      border: `1px solid ${nodeData.status === 'error' ? 'var(--error)' : 'var(--border-default)'}`,
      borderRadius: '10px', fontFamily: 'var(--font-geist-sans), system-ui, sans-serif',
    }}>
      {/* Header */}
      <div style={{
        height: '40px', background: 'var(--bg-elevated)', borderRadius: '10px 10px 0 0',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 12px', borderBottom: '1px solid var(--border-default)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '13px', color: 'var(--text-secondary)' }}>▶</span>
          <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>Video Node</span>
        </div>
        <Badge status={nodeData.status} />
      </div>

      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {/* Frame 1 */}
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontFamily: 'var(--font-geist-mono), monospace' }}>FRAME 1</div>
          {(nodeData.frame1Base64 || nodeData.frame1Url)
            ? connectedFrame(true, nodeData.frame1Url, nodeData.frame1Base64)
            : <FrameUploadButton label="Frame 1" hasImage={false} onUpload={(b64) => updateNodeData(id, { frame1Base64: b64 })} disabled={isGenerating} />
          }
        </div>

        {/* Frame 2 */}
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontFamily: 'var(--font-geist-mono), monospace' }}>
            FRAME 2 <span style={{ color: 'var(--border-hover)' }}>(optional)</span>
          </div>
          {nodeData.frame2Base64
            ? connectedFrame(true, undefined, nodeData.frame2Base64)
            : <FrameUploadButton label="Frame 2" hasImage={false} onUpload={(b64) => updateNodeData(id, { frame2Base64: b64 })} disabled={isGenerating} />
          }
        </div>

        <Textarea placeholder="Describe the motion..." value={localPrompt}
          onChange={(e) => setLocalPrompt(e.target.value)} minHeight={70} disabled={isGenerating} />

        {nodeData.error && (
          <div style={{ fontSize: '11px', color: 'var(--error)', padding: '4px 8px', background: 'var(--tint-error-bg)', border: '1px solid var(--tint-error-border)', borderRadius: '5px' }}>
            {nodeData.error}
          </div>
        )}

        <Button variant="primary" fullWidth loading={isGenerating} onClick={handleGenerate}
          disabled={!localPrompt.trim() && !nodeData.frame1Base64}>
          {isGenerating ? 'Generating...' : 'Generate Video ▶'}
        </Button>

        {isGenerating && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '11px', color: 'var(--warning)' }}>⏳ Generating... ({fmt(elapsed)})</span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-geist-mono), monospace' }}>
                {nodeData.progress ?? 0}%
              </span>
            </div>
            <div style={{ height: '3px', background: 'var(--border-default)', borderRadius: '2px', overflow: 'hidden' }}>
              <div style={{
                height: '100%', background: 'var(--accent)', borderRadius: '2px',
                width: `${nodeData.progress ?? 0}%`, transition: 'width 500ms ease',
                minWidth: '10%',
              }} />
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Veo 3.1 takes up to 6 minutes. Polling every 5s.
            </div>
          </div>
        )}

        {nodeData.status === 'done' && nodeData.outputVideoUrl && (
          <div style={{ borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--border-default)' }}>
            <video src={nodeData.outputVideoUrl} controls style={{ width: '100%', height: '160px', objectFit: 'cover', background: '#000', display: 'block' }} />
            <div style={{ padding: '6px 8px', background: 'var(--bg-input)', display: 'flex', gap: '12px' }}>
              {['8s', '720p', '9:16'].map((t) => (
                <span key={t} style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-geist-mono), monospace' }}>{t}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      <Handle type="target" position={Position.Left}  id="frame1" style={{ top: '35%' }} title="Frame 1 input" />
      <Handle type="target" position={Position.Left}  id="frame2" style={{ top: '65%' }} title="Frame 2 input" />
      <Handle type="source" position={Position.Right} id="output" style={{ top: '50%' }} title="Video output" />
    </div>
  )
}

export default memo(VideoNode)
