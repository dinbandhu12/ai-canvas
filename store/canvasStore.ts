import { create } from 'zustand'
import { Node, Edge, addEdge, Connection } from '@xyflow/react'
import { AnyNodeData, Project } from '@/types/nodes'
import { supabase } from '@/lib/supabase'

let saveTimeout: ReturnType<typeof setTimeout> | null = null

interface CanvasStore {
  nodes: Node[]
  edges: Edge[]
  projects: Project[]
  currentProjectId: string | null
  lastSaved: Date | null
  isSaving: boolean

  // Node/Edge setters
  setNodes: (nodes: Node[] | ((prev: Node[]) => Node[])) => void
  setEdges: (edges: Edge[] | ((prev: Edge[]) => Edge[])) => void

  // Node actions
  addNode: (type: string, position?: { x: number; y: number }) => void
  updateNodeData: (id: string, data: Partial<AnyNodeData>) => void
  onConnect: (connection: Connection) => void

  // Canvas persistence
  saveCanvas: () => void
  loadCanvas: (projectId: string) => Promise<void>

  // Project management
  setProjects: (projects: Project[]) => void
  createProject: (name: string) => Promise<Project | null>
  deleteProject: (id: string) => Promise<void>
  setCurrentProject: (id: string) => void

  // Internals
  _scheduleSave: () => void
}

const DEFAULT_NODE_POSITION = { x: 100, y: 100 }

function generateId(): string {
  return Math.random().toString(36).substr(2, 9)
}

function getDefaultNodeData(type: string): AnyNodeData {
  switch (type) {
    case 'imageNode':
      return { status: 'idle', prompt: '' }
    case 'videoNode':
      return { status: 'idle', prompt: '' }
    case 'voiceNode':
      return { status: 'idle', text: '', voice: 'Aoede' }
    case 'scriptNode':
      return { status: 'idle', storyIdea: '' }
    case 'exportNode':
      return { status: 'idle', videoUrls: [] }
    default:
      return { status: 'idle' } as AnyNodeData
  }
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  nodes: [],
  edges: [],
  projects: [],
  currentProjectId: null,
  lastSaved: null,
  isSaving: false,

  setNodes: (nodes) =>
    set((state) => ({
      nodes: typeof nodes === 'function' ? nodes(state.nodes) : nodes,
    })),

  setEdges: (edges) =>
    set((state) => ({
      edges: typeof edges === 'function' ? edges(state.edges) : edges,
    })),

  addNode: (type, position) => {
    const id = generateId()
    const nodeData = getDefaultNodeData(type)
    const newNode: Node = {
      id,
      type,
      position: position ?? { x: 200 + Math.random() * 100, y: 200 + Math.random() * 100 },
      data: nodeData as unknown as Record<string, unknown>,
    }
    set((state) => ({ nodes: [...state.nodes, newNode] }))
    get()._scheduleSave()
  },

  updateNodeData: (id, data) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, data: { ...node.data, ...data } } : node
      ),
    }))
    get()._scheduleSave()
  },

  onConnect: (connection) => {
    set((state) => {
      const newEdges = addEdge(
        {
          ...connection,
          type: 'animatedEdge',
          animated: false,
        },
        state.edges
      )

      // Node chaining: copy output data when connecting ImageNode -> ImageNode
      const sourceNode = state.nodes.find((n) => n.id === connection.source)
      const targetNode = state.nodes.find((n) => n.id === connection.target)

      if (
        sourceNode?.type === 'imageNode' &&
        targetNode?.type === 'imageNode'
      ) {
        const sourceData = sourceNode.data as any
        if (sourceData.outputImageBase64 || sourceData.outputImageUrl) {
          const updatedNodes = state.nodes.map((n) =>
            n.id === targetNode.id
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    referenceImageBase64: sourceData.outputImageBase64,
                    referenceImageUrl: sourceData.outputImageUrl,
                  },
                }
              : n
          )
          setTimeout(() => get()._scheduleSave(), 0)
          return { edges: newEdges, nodes: updatedNodes }
        }
      }

      // ImageNode -> VideoNode: pass image as frame1
      if (sourceNode?.type === 'imageNode' && targetNode?.type === 'videoNode') {
        const sourceData = sourceNode.data as any
        if (sourceData.outputImageBase64 || sourceData.outputImageUrl) {
          const updatedNodes = state.nodes.map((n) =>
            n.id === targetNode.id
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    frame1Base64: sourceData.outputImageBase64,
                    frame1Url: sourceData.outputImageUrl,
                  },
                }
              : n
          )
          setTimeout(() => get()._scheduleSave(), 0)
          return { edges: newEdges, nodes: updatedNodes }
        }
      }

      // ScriptNode -> VoiceNode: pass script as text
      if (sourceNode?.type === 'scriptNode' && targetNode?.type === 'voiceNode') {
        const sourceData = sourceNode.data as any
        if (sourceData.generatedScript) {
          const updatedNodes = state.nodes.map((n) =>
            n.id === targetNode.id
              ? { ...n, data: { ...n.data, text: sourceData.generatedScript } }
              : n
          )
          setTimeout(() => get()._scheduleSave(), 0)
          return { edges: newEdges, nodes: updatedNodes }
        }
      }

      setTimeout(() => get()._scheduleSave(), 0)
      return { edges: newEdges }
    })
  },

  _scheduleSave: () => {
    if (saveTimeout) clearTimeout(saveTimeout)
    saveTimeout = setTimeout(() => {
      get().saveCanvas()
    }, 1000)
  },

  saveCanvas: async () => {
    const { currentProjectId, nodes, edges } = get()
    if (!currentProjectId) return

    set({ isSaving: true })

    try {
      // Check if canvas exists for this project
      const { data: existing } = await supabase
        .from('canvases')
        .select('id')
        .eq('project_id', currentProjectId)
        .single()

      if (existing) {
        await supabase
          .from('canvases')
          .update({ nodes: nodes as any, edges: edges as any, updated_at: new Date().toISOString() })
          .eq('project_id', currentProjectId)
      } else {
        await supabase
          .from('canvases')
          .insert({ project_id: currentProjectId, nodes: nodes as any, edges: edges as any })
      }

      set({ lastSaved: new Date(), isSaving: false })
    } catch (error) {
      console.error('Failed to save canvas:', error)
      set({ isSaving: false })
    }
  },

  loadCanvas: async (projectId: string) => {
    try {
      const { data } = await supabase
        .from('canvases')
        .select('nodes, edges')
        .eq('project_id', projectId)
        .single()

      if (data) {
        set({
          nodes: (data.nodes as Node[]) ?? [],
          edges: (data.edges as Edge[]) ?? [],
          currentProjectId: projectId,
        })
      } else {
        set({ nodes: [], edges: [], currentProjectId: projectId })
      }
    } catch (error) {
      console.error('Failed to load canvas:', error)
      set({ nodes: [], edges: [], currentProjectId: projectId })
    }
  },

  setProjects: (projects) => set({ projects }),

  createProject: async (name: string) => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .insert({ name })
        .select()
        .single()

      if (error) throw error

      const project = data as Project
      set((state) => ({ projects: [...state.projects, project] }))
      return project
    } catch (error) {
      console.error('Failed to create project:', error)
      return null
    }
  },

  deleteProject: async (id: string) => {
    try {
      await supabase.from('projects').delete().eq('id', id)
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        currentProjectId: state.currentProjectId === id ? null : state.currentProjectId,
      }))
    } catch (error) {
      console.error('Failed to delete project:', error)
    }
  },

  setCurrentProject: (id: string) => {
    set({ currentProjectId: id })
    get().loadCanvas(id)
  },
}))
