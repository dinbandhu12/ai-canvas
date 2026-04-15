import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Lazy-init client-side Supabase client
let _supabase: SupabaseClient | null = null

export function getSupabaseClient(): SupabaseClient {
  if (!_supabase) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !key) {
      // Return a dummy client during build/SSR when env vars are missing
      throw new Error('Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.')
    }
    _supabase = createClient(url, key)
  }
  return _supabase
}

// For client-side use — falls back gracefully if not configured
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    try {
      const client = getSupabaseClient()
      return (client as any)[prop]
    } catch {
      // Return no-op functions when Supabase is not configured
      return () => Promise.resolve({ data: null, error: new Error('Supabase not configured') })
    }
  },
})

// Server-side Supabase client with service role (for API routes)
export function createServiceClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Supabase service role is not configured.')
  }
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
