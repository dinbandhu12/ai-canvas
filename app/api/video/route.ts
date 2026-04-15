import { NextRequest, NextResponse } from 'next/server'
import { getAIClient } from '@/lib/google-ai'

export async function POST(req: NextRequest) {
  try {
    const { prompt, frame1Base64, frame2Base64 } = await req.json()

    if (!prompt?.trim() && !frame1Base64) {
      return NextResponse.json(
        { error: 'Prompt or at least Frame 1 is required' },
        { status: 400 }
      )
    }

    const ai = getAIClient()

    const images: any[] = []

    if (frame1Base64) {
      images.push({
        image: {
          imageBytes: frame1Base64,
        },
      })
    }

    if (frame2Base64) {
      images.push({
        image: {
          imageBytes: frame2Base64,
        },
      })
    }

    const operation = await ai.models.generateVideos({
      model: 'veo-3.1-lite-generate-preview',
      prompt: prompt || 'Animate this scene with smooth, cinematic motion',
      config: {
        aspectRatio: '9:16',
        durationSeconds: 8,
        ...(images.length > 0 && { images }),
      },
    })

    return NextResponse.json({
      operationName: operation.name,
    })
  } catch (error: any) {
    console.error('Video generation error:', error)
    return NextResponse.json(
      { error: error.message || 'Video generation failed' },
      { status: 500 }
    )
  }
}
