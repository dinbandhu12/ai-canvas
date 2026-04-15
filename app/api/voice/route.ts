import { NextRequest, NextResponse } from 'next/server'
import { getAIClient } from '@/lib/google-ai'
import { createServiceClient } from '@/lib/supabase'

const VALID_VOICES = ['Aoede', 'Puck', 'Charon', 'Kore', 'Fenrir']

export async function POST(req: NextRequest) {
  try {
    const { text, voice } = await req.json()

    if (!text?.trim()) {
      return NextResponse.json({ error: 'Text is required' }, { status: 400 })
    }

    const voiceName = VALID_VOICES.includes(voice) ? voice : 'Aoede'

    const ai = getAIClient()

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: [{ role: 'user', parts: [{ text }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName,
            },
          },
        },
      },
    })

    const audioData =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data

    if (!audioData) {
      return NextResponse.json({ error: 'No audio generated' }, { status: 500 })
    }

    // Upload WAV to Supabase
    const supabase = createServiceClient()
    const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.wav`
    const buffer = Buffer.from(audioData, 'base64')

    const { error: uploadError } = await supabase.storage
      .from('generated-audio')
      .upload(fileName, buffer, {
        contentType: 'audio/wav',
        upsert: false,
      })

    if (uploadError) {
      console.error('Audio upload error:', uploadError)
      return NextResponse.json({ error: 'Failed to upload audio' }, { status: 500 })
    }

    const { data: urlData } = supabase.storage
      .from('generated-audio')
      .getPublicUrl(fileName)

    return NextResponse.json({ audioUrl: urlData.publicUrl })
  } catch (error: any) {
    console.error('Voice generation error:', error)
    return NextResponse.json(
      { error: error.message || 'Voice generation failed' },
      { status: 500 }
    )
  }
}
