import { createClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim()
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim()

function normalizeSupabaseUrl(value) {
  if (!value) return ''
  try {
    const parsed = new URL(value)
    // Supabase JS butuh origin saja (https://<id>.supabase.co), tanpa /rest/v1/ atau /auth/v1/
    return parsed.origin
  } catch {
    return value.replace(/\/+$/, '')
  }
}

const cleanUrl = normalizeSupabaseUrl(rawUrl)

const isPlaceholder = (value) =>
  !value ||
  value.includes('YOUR_') ||
  value.includes('<PROJECT-ID>') ||
  value.includes('<ANON-KEY')

export const isSupabaseConfigured =
  !isPlaceholder(cleanUrl) &&
  !isPlaceholder(rawKey) &&
  /^https?:\/\//.test(cleanUrl)

export const supabase = isSupabaseConfigured
  ? createClient(cleanUrl, rawKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
