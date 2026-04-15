// Server-side only — never import on client
import { GoogleGenAI } from '@google/genai'

export function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set')
  return new GoogleGenAI({ apiKey })
}
