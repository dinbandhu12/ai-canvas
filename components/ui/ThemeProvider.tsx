'use client'

import { useState, useEffect, useCallback } from 'react'
import { ThemeContext, Theme } from '@/lib/theme'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('dark')

  // Read from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ai-canvas-theme') as Theme | null
      const initial: Theme = saved === 'light' ? 'light' : 'dark'
      setTheme(initial)
      document.documentElement.setAttribute('data-theme', initial)
    } catch {
      // localStorage unavailable
    }
  }, [])

  const toggle = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem('ai-canvas-theme', next)
        document.documentElement.setAttribute('data-theme', next)
      } catch {
        // ignore
      }
      return next
    })
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  )
}
