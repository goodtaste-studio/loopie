import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

// `session` empieza en `undefined` (todavía no comprobado) y pasa a
// `null` (sin sesión) o al objeto de sesión real una vez resuelto.
export function useAuth() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    let isMounted = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isMounted) setSession(session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) setSession(session ?? null)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const loading = session === undefined
  const userId = session?.user?.id ?? null
  const isAnonymous = session?.user?.is_anonymous ?? false
  const email = session?.user?.email ?? null

  // Entra como invitada: crea (o reutiliza) una sesión anónima.
  const continueAsGuest = async () => {
    const { error } = await supabase.auth.signInAnonymously()
    if (error) throw error
  }

  // Si ya había sesión anónima, la "convertimos" en cuenta real
  // (mismo user_id) para que sus proyectos existentes pasen a
  // pertenecerle. Si no había sesión, crea una cuenta nueva normal.
  // Devuelve `true` si la sesión ya quedó confirmada (sin email de
  // por medio) o `false` si falta confirmar el correo.
  const signUpOrLink = async (email, password) => {
    if (session?.user && isAnonymous) {
      const { error } = await supabase.auth.updateUser({ email, password })
      if (error) throw error
    } else {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
    }

    const {
      data: { session: refreshedSession },
    } = await supabase.auth.getSession()
    return !(refreshedSession?.user?.is_anonymous ?? false)
  }

  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  const requestPasswordReset = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/restablecer-contrasena`,
    })
    if (error) throw error
  }

  const updatePassword = async (password) => {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
  }

  const updateEmail = async (newEmail) => {
    const { error } = await supabase.auth.updateUser({ email: newEmail })
    if (error) throw error
  }

  // Borra la cuenta y, por cascade en la base de datos, todos sus
  // proyectos/secciones/diario/materiales/categorías. `auth.users` no es
  // accesible por PostgREST, así que llama a una función `security definer`
  // (ver supabase/schema.sql) que hace el delete con privilegios elevados.
  const deleteAccount = async () => {
    const { error } = await supabase.rpc('delete_own_account')
    if (error) throw error
    try {
      await supabase.auth.signOut()
    } catch {
      // La usuaria ya no existe en el servidor; solo limpiamos el estado local.
    }
  }

  return {
    session,
    userId,
    email,
    isAnonymous,
    loading,
    continueAsGuest,
    signUpOrLink,
    signIn,
    signOut,
    requestPasswordReset,
    updatePassword,
    updateEmail,
    deleteAccount,
  }
}
