import { NextRequest, NextResponse } from 'next/server'
import { getAIClient } from '@/lib/google-ai'

const SYSTEM_PROMPT = `You are a creative director for animated YouTube Shorts. Given a story idea, write a short animated story script and break it into scenes for image generation. Return ONLY valid JSON with no markdown, no backticks:
{
  "script": "the full narration script",
  "scenes": ["scene 1 image prompt", "scene 2 image prompt", "scene 3 image prompt", "scene 4 image prompt", "scene 5 image prompt"]
}

Each scene should be a detailed image generation prompt: vivid, specific art style, lighting, mood, composition. Include style keywords like "cinematic", "animated", "vibrant colors" etc. Generate 4-6 scenes.`

export async function POST(req: NextRequest) {
  try {
    const { storyIdea } = await req.json()

    if (!storyIdea?.trim()) {
      return NextResponse.json({ error: 'Story idea is required' }, { status: 400 })
    }

    const ai = getAIClient()

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [{ text: `${SYSTEM_PROMPT}\n\nStory idea: ${storyIdea}` }],
        },
      ],
      config: {
        temperature: 0.8,
        maxOutputTokens: 2048,
      },
    })

    const rawText = response.candidates?.[0]?.content?.parts?.[0]?.text ?? ''

    // Clean and parse JSON
    const cleaned = rawText
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim()

    let parsed: { script: string; scenes: string[] }

    try {
      parsed = JSON.parse(cleaned)
    } catch {
      return NextResponse.json(
        { error: 'Failed to parse AI response as JSON' },
        { status: 500 }
      )
    }

    if (!parsed.script || !Array.isArray(parsed.scenes)) {
      return NextResponse.json(
        { error: 'Invalid response format from AI' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      script: parsed.script,
      scenes: parsed.scenes,
    })
  } catch (error: any) {
    console.error('Script generation error:', error)
    return NextResponse.json(
      { error: error.message || 'Script generation failed' },
      { status: 500 }
    )
  }
}
