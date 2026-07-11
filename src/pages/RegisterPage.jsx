import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const inputClass =
  'w-full rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none'

function RegisterPage({ auth }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [pendingConfirmation, setPendingConfirmation] = useState(false)

  const willMigrateProjects = auth.isAnonymous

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
      const confirmed = await auth.signUpOrLink(email.trim(), password)
      if (confirmed) {
        navigate('/')
      } else {
        setPendingConfirmation(true)
      }
    } catch (err) {
      setError(err?.message ?? 'No se pudo crear la cuenta. Intenta de nuevo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (pendingConfirmation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-4">
        <div className="w-full max-w-sm text-center">
          <h1 className="mb-3 font-display text-2xl text-ink">
            Revisa tu correo
          </h1>
          <p className="text-sm text-ink/60">
            Te enviamos un enlace de confirmación a <strong>{email}</strong>.
            {willMigrateProjects &&
              ' En cuanto confirmes, tus proyectos actuales quedarán guardados en tu nueva cuenta.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-8 w-full rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90"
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
        <h1 className="mb-1 text-center font-display text-3xl text-ink">
          Crear cuenta
        </h1>
        <p className="mb-8 text-center text-sm text-ink/60">
          {willMigrateProjects
            ? 'Tus proyectos actuales se guardarán en tu nueva cuenta.'
            : 'Guarda tus proyectos para siempre.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            autoComplete="email"
            required
            className={inputClass}
          />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña"
            autoComplete="new-password"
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
            {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-ink/60">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-medium text-ink hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  )
}

export default RegisterPage
