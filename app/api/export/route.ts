import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { concatenateVideos, mergeVideoAudio, cleanupFiles } from '@/lib/ffmpeg'

export const dynamic = 'force-dynamic'
import { createWriteStream, copyFileSync, readFileSync } from 'fs'
import { join } from 'path'
import https from 'https'
import http from 'http'

async function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http
    const file = createWriteStream(dest)
    protocol
      .get(url, (res) => {
        res.pipe(file)
        file.on('finish', () => {
          file.close()
          resolve()
        })
      })
      .on('error', (err) => {
        file.destroy()
        reject(err)
      })
  })
}

export async function POST(req: NextRequest) {
  const tmpFiles: string[] = []
  const tmpDir = '/tmp'

  try {
    const { videoUrls, audioUrl } = await req.json()

    if (!videoUrls || videoUrls.length === 0) {
      return NextResponse.json({ error: 'At least one video URL required' }, { status: 400 })
    }

    // Download all video files
    const videoPaths: string[] = []
    for (let i = 0; i < videoUrls.length; i++) {
      const videoPath = join(tmpDir, `video-${Date.now()}-${i}.mp4`)
      await downloadFile(videoUrls[i], videoPath)
      videoPaths.push(videoPath)
      tmpFiles.push(videoPath)
    }

    const concatenatedPath = join(tmpDir, `concat-${Date.now()}.mp4`)
    tmpFiles.push(concatenatedPath)

    if (videoPaths.length === 1) {
      copyFileSync(videoPaths[0], concatenatedPath)
    } else {
      await concatenateVideos(videoPaths, concatenatedPath)
    }

    let finalPath = concatenatedPath

    // Merge audio if provided
    if (audioUrl) {
      const audioPath = join(tmpDir, `audio-${Date.now()}.wav`)
      await downloadFile(audioUrl, audioPath)
      tmpFiles.push(audioPath)

      const mergedPath = join(tmpDir, `final-${Date.now()}.mp4`)
      tmpFiles.push(mergedPath)

      await mergeVideoAudio(concatenatedPath, audioPath, mergedPath)
      finalPath = mergedPath
    }

    // Upload to Supabase
    const supabase = createServiceClient()
    const fileName = `export-${Date.now()}.mp4`
    const fileBuffer = readFileSync(finalPath)

    const { error: uploadError } = await supabase.storage
      .from('exports')
      .upload(fileName, fileBuffer, {
        contentType: 'video/mp4',
        upsert: false,
      })

    if (uploadError) {
      console.error('Export upload error:', uploadError)
      return NextResponse.json({ error: 'Failed to upload export' }, { status: 500 })
    }

    const { data: urlData } = supabase.storage.from('exports').getPublicUrl(fileName)

    cleanupFiles(tmpFiles)

    return NextResponse.json({ exportUrl: urlData.publicUrl })
  } catch (error: unknown) {
    cleanupFiles(tmpFiles)
    const msg = error instanceof Error ? error.message : 'Export failed'
    console.error('Export error:', error)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
