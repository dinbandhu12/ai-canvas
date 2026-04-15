export type NodeStatus = 'idle' | 'generating' | 'done' | 'error'

export interface BaseNodeData {
  label?: string
  status: NodeStatus
  error?: string
}

export interface ImageNodeData extends BaseNodeData {
  prompt: string
  referenceImageUrl?: string
  referenceImageBase64?: string
  outputImageUrl?: string
  outputImageBase64?: string
}

export interface VideoNodeData extends BaseNodeData {
  prompt: string
  frame1Url?: string
  frame1Base64?: string
  frame2Url?: string
  frame2Base64?: string
  outputVideoUrl?: string
  operationName?: string
  duration?: number
  progress?: number
  elapsedSeconds?: number
}

export interface VoiceNodeData extends BaseNodeData {
  text: string
  voice: string
  outputAudioUrl?: string
}

export interface ScriptNodeData extends BaseNodeData {
  storyIdea: string
  generatedScript?: string
  scenes?: string[]
}

export interface ExportNodeData extends BaseNodeData {
  videoUrls: string[]
  audioUrl?: string
  outputMp4Url?: string
  progress?: number
}

export type AnyNodeData =
  | ImageNodeData
  | VideoNodeData
  | VoiceNodeData
  | ScriptNodeData
  | ExportNodeData

export interface Project {
  id: string
  name: string
  created_at: string
  updated_at: string
}
