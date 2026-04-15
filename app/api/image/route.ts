import { NextRequest, NextResponse } from 'next/server'
import { getAIClient } from '@/lib/google-ai'
import { createServiceClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  try {
    const { prompt, referenceImageBase64 } = await req.json()

    if (!prompt?.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }

    const ai = getAIClient()

    // Build request contents
    const contents: any[] = []

    if (referenceImageBase64) {
      contents.push({
        inlineData: {
          mimeType: 'image/png',
          data: referenceImageBase64,
        },
      })
      contents.push({ text: `Using the above image as visual reference, generate: ${prompt}` })
    } else {
      contents.push({ text: prompt })
    }

    const response = await ai.models.generateImages({
      model: 'imagen-4.0-fast-generate-001',
      prompt: referenceImageBase64
        ? `Using the provided reference image for visual continuity: ${prompt}`
        : prompt,
      config: {
        numberOfImages: 1,
        aspectRatio: '9:16',
      },
    })

    const imageData = response.generatedImages?.[0]?.image?.imageBytes
    if (!imageData) {
      return NextResponse.json({ error: 'No image generated' }, { status: 500 })
    }

    // Upload to Supabase storage
    const supabase = createServiceClient()
    const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.png`
    const buffer = Buffer.from(imageData, 'base64')

    const { error: uploadError } = await supabase.storage
      .from('generated-images')
      .upload(fileName, buffer, {
        contentType: 'image/png',
        upsert: false,
      })

    if (uploadError) {
      console.error('Supabase upload error:', uploadError)
      // Return base64 as fallback if upload fails
      return NextResponse.json({
        imageBase64: imageData,
        imageUrl: null,
      })
    }

    const { data: urlData } = supabase.storage
      .from('generated-images')
      .getPublicUrl(fileName)

    return NextResponse.json({
      imageUrl: urlData.publicUrl,
      imageBase64: imageData,
    })
  } catch (error: any) {
    console.error('Image generation error:', error)
    return NextResponse.json(
      { error: error.message || 'Image generation failed' },
      { status: 500 }
    )
  }
}
