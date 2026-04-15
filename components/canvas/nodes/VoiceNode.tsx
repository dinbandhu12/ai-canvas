'use client'

import { memo, useCallback, useRef, useState } from 'react'
import { NodeProps } from '@xyflow/react'
import { VoiceNodeData } from '@/types/nodes'
import { useCanvasStore } from '@/store/canvasStore'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'

const VOICE_OPTIONS = [
  { value: 'Aoede',  label: 'Aoede'  },
  { value: 'Puck',   label: 'Puck'   },
  { value: 'Charon', label: 'Charon' },
  { value: 'Kore',   label: 'Kore'   },
  { value: 'Fenrir', label: 'Fenrir' },
]

function AudioPlayer({ src }: { src: string }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  const fmt = (s: number) => `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, '0')}`
  const pct = duration ? (currentTime / duration) * 100 : 0

  return (
    <div style={{
      background: 'var(--bg-input)', borderRadius: '6px',
      padding: '10px', border: '1px solid var(--border-default)',
    }}>
      <audio ref={audioRef} src={src}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onEnded={() => setPlaying(false)} />
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button onClick={() => {
          if (!audioRef.current) return
          if (playing) { audioRef.current.pause() } else { void audioRef.current.play() }
          setPlaying(!playing)
        }} style={{
          width: 28, height: 28, borderRadius: '50%',
          background: 'var(--bg-elevated)', border: '1px solid var(--border-hover)',
          color: 'var(--text-primary)', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '11px', flexShrink: 0, transition: 'all 150ms ease',
        }}>
          {playing ? '⏸' : '▶'}
        </button>

        <div style={{ flex: 1 }}>
          <input type="range" min={0} max={duration || 0} step={0.1} value={currentTime}
            onChange={(e) => {
              const t = parseFloat(e.target.value)
              if (audioRef.current) audioRef.current.currentTime = t
              setCurrentTime(t)
            }}
            style={{
              width: '100%', height: '4px', appearance: 'none',
              background: `linear-gradient(to right, var(--accent) ${pct}%, var(--border-default) ${pct}%)`,
              borderRadius: '2px', cursor: 'pointer', outline: 'none',
            }} />
        </div>

        <span style={{
          fontFamily: 'var(--font-geist-mono), monospace',
          fontSize: '11px', color: 'var(--text-muted)', flexShrink: 0,
        }}>
          {fmt(currentTime)}/{fmt(duration)}
        </span>
      </div>
    </div>
  )
}

function VoiceNode({ id, data }: NodeProps) {
  const nodeData = data as unknown as VoiceNodeData
  const { updateNodeData } = useCanvasStore()
  const [localText, setLocalText] = useState(nodeData.text || '')
  const [localVoice, setLocalVoice] = useState(nodeData.voice || 'Aoede')

  const handleGenerate = useCallback(async () => {
    if (!localText.trim()) return
    updateNodeData(id, { status: 'generating', error: undefined, text: localText, voice: localVoice })
    try {
      const res = await fetch('/api/voice', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: localText, voice: localVoice }),
      })
      const json = await res.json()
      if (!res.ok || json.error) {
        updateNodeData(id, { status: 'error', error: json.error || 'Voice generation failed' }); return
      }
      updateNodeData(id, { status: 'done', outputAudioUrl: json.audioUrl })
    } catch {
      updateNodeData(id, { status: 'error', error: 'Network error' })
    }
  }, [id, localText, localVoice, updateNodeData])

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
          <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '13px', color: 'var(--text-secondary)' }}>♪</span>
          <span style={{ fontFamily: 'var(--font-geist-mono), monospace', fontSize: '12px', color: 'var(--text-primary)', fontWeight: 500 }}>Voice Node</span>
        </div>
        <Badge status={nodeData.status} />
      </div>

      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <Textarea placeholder="Enter script text for voice generation..." value={localText}
          onChange={(e) => setLocalText(e.target.value)} minHeight={120} disabled={isGenerating} />

        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', fontFamily: 'var(--font-geist-mono), monospace' }}>VOICE</div>
          <Select options={VOICE_OPTIONS} value={localVoice} onChange={(e) => setLocalVoice(e.target.value)} disabled={isGenerating} />
        </div>

        {nodeData.error && (
          <div style={{ fontSize: '11px', color: 'var(--error)', padding: '4px 8px', background: 'var(--tint-error-bg)', border: '1px solid var(--tint-error-border)', borderRadius: '5px' }}>
            {nodeData.error}
          </div>
        )}

        <Button variant="primary" fullWidth loading={isGenerating} onClick={handleGenerate} disabled={!localText.trim()}>
          {isGenerating ? 'Generating...' : 'Generate Voice ▶'}
        </Button>

        {nodeData.outputAudioUrl && <AudioPlayer src={nodeData.outputAudioUrl} />}
      </div>
    </div>
  )
}

export default memo(VoiceNode)
