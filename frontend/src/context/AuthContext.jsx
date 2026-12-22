import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { fileToDataUrl } from '../lib/formatters'
import {
  getDemoSession,
  signInDemo,
  signInDemoGoogle,
  signOutDemo,
  signUpDemo,
  updateDemoPassword,
  updateDemoProfile,
} from '../lib/localDemoStore'

const AuthContext = createContext(null)

async function fetchOrCreateSupabaseProfile(authUser) {
  const { data: existing, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle()

  if (!error && existing) return existing

  const fallbackUsername =
    authUser.user_metadata?.username ||
    authUser.user_metadata?.full_name ||
    authUser.user_metadata?.name ||
    authUser.email?.split('@')[0] ||
    'Pengguna'

  const payload = {
    id: authUser.id,
    username: fallbackUsername,
    email: authUser.email,
    avatar_url: authUser.user_metadata?.avatar_url || null,
  }

  const { data: created } = await supabase
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .maybeSingle()

  return created || payload
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)

  useEffect(() => {
    let active = true

    if (!isSupabaseConfigured) {
      const demo = getDemoSession()
      if (demo) {
        setUser({ id: demo.id, email: demo.email })
        setProfile({
          id: demo.id,
          username: demo.username,
          email: demo.email,
          avatar_url: demo.avatar_url || null,
          updated_at: demo.updated_at,
        })
      }
      setLoading(false)
      return undefined
    }

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!active) return
      if (session?.user) {
        setUser(session.user)
        const prof = await fetchOrCreateSupabaseProfile(session.user)
        if (active) setProfile(prof)
      } else {
        setUser(null)
        setProfile(null)
      }
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
      }
      if (session?.user) {
        setUser(session.user)
        const prof = await fetchOrCreateSupabaseProfile(session.user)
        if (active) setProfile(prof)
      } else {
        setUser(null)
        setProfile(null)
      }
      setLoading(false)
    })

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])

  const signInWithEmail = useCallback(async ({ email, password }) => {
    if (!isSupabaseConfigured) {
      const demo = signInDemo(email, password)
      setUser({ id: demo.id, email: demo.email })
      setProfile({
        id: demo.id,
        username: demo.username,
        email: demo.email,
        avatar_url: demo.avatar_url || null,
        updated_at: demo.updated_at,
      })
      return { user: demo }
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      if (/invalid login credentials/i.test(error.message)) {
        throw new Error('Email atau password tidak sesuai.')
      }
      if (/email not confirmed/i.test(error.message)) {
        throw new Error('Email belum dikonfirmasi. Silakan cek kotak masuk Gmail Anda.')
      }
      throw new Error(error.message)
    }
    return data
  }, [])

  const signUpWithEmail = useCallback(async ({ username, email, password }) => {
    if (!isSupabaseConfigured) {
      const demo = signUpDemo({ username, email, password })
      setUser({ id: demo.id, email: demo.email })
      setProfile({
        id: demo.id,
        username: demo.username,
        email: demo.email,
        avatar_url: null,
        updated_at: demo.updated_at,
      })
      return { user: demo, needsEmailConfirm: false }
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: {
          username: username.trim(),
          full_name: username.trim(),
        },
      },
    })
    if (error) {
      if (/already registered/i.test(error.message)) {
        throw new Error('Email ini sudah terdaftar. Silakan masuk atau gunakan Lupa Password.')
      }
      throw new Error(error.message)
    }
    const needsEmailConfirm = Boolean(data.user && !data.session)
    return { ...data, needsEmailConfirm }
  }, [])

  const signInWithGoogle = useCallback(async () => {
    if (!isSupabaseConfigured) {
      const demo = signInDemoGoogle()
      setUser({ id: demo.id, email: demo.email })
      setProfile({
        id: demo.id,
        username: demo.username,
        email: demo.email,
        avatar_url: null,
        updated_at: demo.updated_at,
      })
      return { demo: true }
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    })
    if (error) throw new Error(error.message)
    return data
  }, [])

  const sendPasswordResetEmail = useCallback(async (email) => {
    if (!isSupabaseConfigured) {
      return { demo: true, email: email.trim().toLowerCase() }
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw new Error(error.message)
    return { demo: false, email: email.trim() }
  }, [])

  const updatePassword = useCallback(async (newPassword, demoEmail = '') => {
    if (!isSupabaseConfigured) {
      updateDemoPassword(demoEmail, newPassword)
      setIsPasswordRecovery(false)
      return
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw new Error(error.message)
    setIsPasswordRecovery(false)
    await supabase.auth.signOut()
  }, [])

  const updateUsername = useCallback(
    async (newUsername) => {
      if (!user) throw new Error('Anda belum masuk.')
      const clean = newUsername.trim()
      if (clean.length < 2) {
        throw new Error('Username minimal 2 karakter.')
      }

      if (!isSupabaseConfigured) {
        const updated = updateDemoProfile(user.id, { username: clean })
        setProfile((prev) => ({ ...prev, username: updated.username, updated_at: updated.updated_at }))
        return updated
      }

      const { data, error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            email: user.email,
            username: clean,
            avatar_url: profile?.avatar_url || null,
          },
          { onConflict: 'id' }
        )
        .select()
        .single()

      if (error) throw new Error(error.message)
      setProfile(data)
      return data
    },
    [user, profile?.avatar_url]
  )

  const uploadAvatar = useCallback(
    async (file) => {
      if (!user) throw new Error('Anda belum masuk.')
      if (!file.type.startsWith('image/')) {
        throw new Error('File foto profil harus berupa gambar (JPG/PNG/WEBP).')
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('Ukuran foto profil maksimal 5 MB.')
      }

      if (!isSupabaseConfigured) {
        const dataUrl = await fileToDataUrl(file)
        const updated = updateDemoProfile(user.id, { avatar_url: dataUrl })
        setProfile((prev) => ({ ...prev, avatar_url: updated.avatar_url, updated_at: updated.updated_at }))
        return updated.avatar_url
      }

      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
      const filePath = `${user.id}/avatar_${Date.now()}.${ext || 'jpg'}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          contentType: file.type,
          upsert: true,
          cacheControl: '3600',
        })
      if (uploadError) throw new Error(uploadError.message || 'Gagal mengunggah foto profil.')

      const { data: pubData } = supabase.storage.from('avatars').getPublicUrl(filePath)
      const publicUrl = `${pubData.publicUrl}?t=${Date.now()}`

      const { data: updated, error: dbError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            email: user.email,
            username: profile?.username || user.email?.split('@')[0] || 'Pengguna',
            avatar_url: publicUrl,
          },
          { onConflict: 'id' }
        )
        .select()
        .single()

      if (dbError) throw new Error(dbError.message)
      setProfile(updated)
      return publicUrl
    },
    [user, profile?.username]
  )

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured) {
      signOutDemo()
      setUser(null)
      setProfile(null)
      return
    }
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isDemoMode: !isSupabaseConfigured,
        isPasswordRecovery,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendPasswordResetEmail,
        updatePassword,
        updateUsername,
        uploadAvatar,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider.')
  return ctx
}
