'use client'

import { useCallback } from 'react'
import {
  ReactFlow,
  Controls,
  MiniMap,
  NodeTypes,
  EdgeTypes,
  NodeChange,
  EdgeChange,
  applyNodeChanges,
  applyEdgeChanges,
  ReactFlowProvider,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { useCanvasStore } from '@/store/canvasStore'
import { useTheme } from '@/lib/theme'
import { AnimatedEdge } from '@/components/canvas/edges/AnimatedEdge'
import ImageNode from '@/components/canvas/nodes/ImageNode'
import VideoNode from '@/components/canvas/nodes/VideoNode'
import VoiceNode from '@/components/canvas/nodes/VoiceNode'
import ScriptNode from '@/components/canvas/nodes/ScriptNode'
import ExportNode from '@/components/canvas/nodes/ExportNode'

const nodeTypes: NodeTypes = {
  imageNode: ImageNode,
  videoNode: VideoNode,
  voiceNode: VoiceNode,
  scriptNode: ScriptNode,
  exportNode: ExportNode,
}

const edgeTypes: EdgeTypes = {
  animatedEdge: AnimatedEdge,
}

function CanvasInner() {
  const { nodes, edges, setNodes, setEdges, onConnect } = useCanvasStore()
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [setNodes]
  )

  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    [setEdges]
  )

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }} className="canvas-bg">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={onConnect}
        defaultEdgeOptions={{ type: 'animatedEdge' }}
        fitView
        fitViewOptions={{ padding: 0.2, maxZoom: 1.5 }}
        minZoom={0.2}
        maxZoom={2}
        deleteKeyCode="Delete"
        style={{ background: 'transparent' }}
        proOptions={{ hideAttribution: true }}
      >
        <Controls position="bottom-right" style={{ bottom: 16, right: 16 }} />
        <MiniMap
          position="bottom-left"
          nodeColor={isDark ? '#161616' : '#E8E8E6'}
          maskColor={isDark ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)'}
        />
      </ReactFlow>
    </div>
  )
}

export function CanvasWrapper() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  )
}
