import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const inputClass =
  'w-full rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none'

function ResetPasswordPage({ auth }) {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      await auth.updatePassword(password)
      setDone(true)
    } catch (err) {
      setError('No se pudo actualizar la contraseña. Intenta de nuevo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (auth.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4 text-center">
        <p className="text-sm text-ink/60">Cargando...</p>
      </div>
    )
  }

  if (!auth.userId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4 text-center">
        <div className="w-full max-w-sm">
          <h1 className="mb-3 font-display text-2xl text-ink">
            Enlace no válido
          </h1>
          <p className="text-sm text-ink/60">
            Este enlace para restablecer la contraseña no es válido o ha
            expirado.
          </p>
          <Link
            to="/recuperar-contrasena"
            className="mt-6 inline-block text-sm font-medium text-ink hover:underline"
          >
            Solicitar uno nuevo
          </Link>
        </div>
      </div>
    )
  }

  if (done) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4 text-center">
        <div className="w-full max-w-sm">
          <h1 className="mb-3 font-display text-2xl text-ink">
            Contraseña actualizada
          </h1>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 w-full rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90"
          >
            Ir a mis proyectos
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-8 text-center font-display text-3xl text-ink">
          Nueva contraseña
        </h1>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Nueva contraseña"
            autoComplete="new-password"
            autoFocus
            required
            className={inputClass}
          />
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Confirmar contraseña"
            autoComplete="new-password"
            required
            className={inputClass}
          />

          {error && (
            <p className="text-center text-sm text-brand-red">{error}</p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-50"
          >
            {isSubmitting ? 'Guardando...' : 'Guardar contraseña'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default ResetPasswordPage
