'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, isFirebaseConfigured } from '@/lib/firebase'
import { TopBar } from '@/components/layout/TopBar'
import { Sidebar } from '@/components/layout/Sidebar'
import { CanvasWrapper } from '@/components/canvas/CanvasWrapper'

export default function CanvasPage() {
  const router = useRouter()
  // If Firebase is not configured, skip auth check entirely — start ready
  const [ready, setReady] = useState(!isFirebaseConfigured)

  useEffect(() => {
    // Firebase is not configured: already ready, nothing to do
    if (!isFirebaseConfigured || !auth) return

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace('/login')
      } else {
        setReady(true)
      }
    })

    return unsubscribe
  }, [router])

  if (!ready) {
    return (
      <div style={{
        height: '100vh', background: 'var(--bg-base)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <span className="spinner" style={{ width: 24, height: 24 }} />
      </div>
    )
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100vh', background: 'var(--bg-base)', overflow: 'hidden',
    }}>
      <TopBar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar />
        <main style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          <CanvasWrapper />
        </main>
      </div>
    </div>
  )
}
