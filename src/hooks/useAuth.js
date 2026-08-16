import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

// `session` empieza en `undefined` (todavía no comprobado) y pasa a
// `null` (sin sesión) o al objeto de sesión real una vez resuelto.
export function useAuth() {
  const [session, setSession] = useState(undefined)
  // Distinto de "hay sesión": una sesión anónima de invitada también tiene
  // `userId`, así que ResetPasswordPage no puede usar eso para saber si de
  // verdad llegó desde el enlace de recuperación. Supabase dispara el
  // evento 'PASSWORD_RECOVERY' vía onAuthStateChange específicamente para
  // este caso — lo capturamos aparte en vez de inferirlo de `session`.
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)

  useEffect(() => {
    let isMounted = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isMounted) setSession(session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return
      setSession(session ?? null)
      if (event === 'PASSWORD_RECOVERY') setIsPasswordRecovery(true)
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

  // Redirige a Google y vuelve a `redirectPath` con la sesión ya resuelta
  // (el cliente detecta la sesión en la URL de vuelta automáticamente).
  // `allowLink`: si hay sesión anónima, usa `linkIdentity` para conservar
  // el mismo user_id (y sus proyectos) en vez de crear una identidad
  // aparte — igual que `signUpOrLink` hace para email/contraseña. Login
  // pasa `allowLink: false` a propósito: "iniciar sesión" es entrar a una
  // cuenta YA EXISTENTE, no convertir la sesión invitada actual en ella
  // (mezclar los proyectos de invitada en una cuenta ajena sería un bug,
  // no una migración). `linkIdentity` requiere "Manual Linking" activado
  // en Supabase Auth — si no lo está, esta llamada lanza error y se
  // gestiona como el resto de errores de red/configuración.
  const signInWithGoogle = async (redirectPath = '/', { allowLink = true } = {}) => {
    const redirectTo = `${window.location.origin}${redirectPath}`
    if (allowLink && session?.user && isAnonymous) {
      const { error } = await supabase.auth.linkIdentity({
        provider: 'google',
        options: { redirectTo },
      })
      if (error) throw error
    } else {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      })
      if (error) throw error
    }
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

  // Cambiar contraseña con sesión normal ya iniciada exige comprobar la
  // actual primero — a diferencia de Restablecer (la sesión de
  // recuperación ya "probó" quién es con el enlace del email),
  // updateUser({password}) por sí solo no verifica nada. signInWithPassword
  // con la actual hace de comprobación: si falla, lanza el mismo error de
  // credenciales inválidas que Login (ver isInvalidCredentialsError).
  const changePassword = async (currentPassword, newPassword) => {
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    })
    if (verifyError) throw verifyError
    const { error } = await supabase.auth.updateUser({ password: newPassword })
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
    isPasswordRecovery,
    loading,
    continueAsGuest,
    signUpOrLink,
    signIn,
    signInWithGoogle,
    signOut,
    requestPasswordReset,
    updatePassword,
    changePassword,
    deleteAccount,
  }
}
