import { createContext, useContext, useEffect, useState } from 'react'
import { getMyProfile } from '../services/bookwormApi'
import { supabase } from '../services/supabase'

const AuthContext = createContext(null)

// Sign-in helpers. They never throw and never keep the password: the caller
// gets { error } or { needsConfirmation } or {} (signed in).

async function signUp(email, password, displayName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  })
  if (error) return { error }
  // With confirmations on, an email that is already registered comes back as a
  // fake user with no identities instead of an error.
  if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
    return { error: { code: 'user_already_exists' } }
  }
  // No session: the reader must confirm their email first.
  if (!data.session) return { needsConfirmation: true }
  return {}
}

async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return error ? { error } : {}
}

async function signOut() {
  const { error } = await supabase.auth.signOut()
  return error ? { error } : {}
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  // null until the reader's profile has loaded; 'Account' if that read fails.
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setLoading(false)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user?.id ?? null

  useEffect(() => {
    if (!userId) return undefined
    let active = true
    getMyProfile(userId)
      .then((profile) => {
        if (active) setProfile({ id: userId, name: profile.displayName || 'Account' })
      })
      .catch(() => {
        if (active) setProfile({ id: userId, name: 'Account' })
      })
    return () => {
      active = false
    }
  }, [userId])

  // Only the current reader's name counts, so a previous reader's never lingers.
  const displayName = userId && profile?.id === userId ? profile.name : null

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        displayName,
        loading,
        signUp,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
