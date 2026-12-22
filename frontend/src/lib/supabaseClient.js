import { createClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

const isPlaceholder = (value) =>
  !value ||
  value.includes('YOUR_') ||
  value.includes('<PROJECT-ID>') ||
  value.includes('<ANON-KEY')

export const isSupabaseConfigured =
  !isPlaceholder(rawUrl) &&
  !isPlaceholder(rawKey) &&
  /^https?:\/\//.test(rawUrl)

export const supabase = isSupabaseConfigured
  ? createClient(rawUrl, rawKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
