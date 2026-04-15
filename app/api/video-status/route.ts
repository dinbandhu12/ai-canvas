import { NextRequest, NextResponse } from 'next/server'
import { getAIClient } from '@/lib/google-ai'
import { createServiceClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const operationName = searchParams.get('operationName')

    if (!operationName) {
      return NextResponse.json({ error: 'operationName is required' }, { status: 400 })
    }

    const ai = getAIClient()

    // Create a minimal operation stub for the SDK
    const operationStub = {
      name: operationName,
      done: false,
      response: undefined,
      metadata: undefined,
      _fromAPIResponse: (_p: unknown) => operationStub,
    } as any

    const operation = await ai.operations.getVideosOperation({ operation: operationStub })

    if (!operation.done) {
      const metadata = (operation.metadata as any)
      const progress = metadata?.progressPercent ?? 0

      return NextResponse.json({ done: false, progress })
    }

    // Operation done — get video bytes
    const videoBytes = operation.response?.generatedVideos?.[0]?.video?.videoBytes

    if (!videoBytes) {
      return NextResponse.json({ error: 'No video data in completed operation' }, { status: 500 })
    }

    // Upload to Supabase
    const supabase = createServiceClient()
    const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.mp4`
    const buffer = Buffer.from(videoBytes, 'base64')

    const { error: uploadError } = await supabase.storage
      .from('generated-videos')
      .upload(fileName, buffer, {
        contentType: 'video/mp4',
        upsert: false,
      })

    if (uploadError) {
      console.error('Supabase video upload error:', uploadError)
      return NextResponse.json({ error: 'Failed to upload video' }, { status: 500 })
    }

    const { data: urlData } = supabase.storage
      .from('generated-videos')
      .getPublicUrl(fileName)

    return NextResponse.json({
      done: true,
      videoUrl: urlData.publicUrl,
    })
  } catch (error: any) {
    console.error('Video status error:', error)
    return NextResponse.json(
      { error: error.message || 'Status check failed' },
      { status: 500 }
    )
  }
}
