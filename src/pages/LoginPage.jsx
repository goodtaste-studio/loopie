import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const inputClass =
  'w-full rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none'

function LoginPage({ auth }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [guestLoading, setGuestLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setError(null)
    try {
      await auth.signIn(email.trim(), password)
      navigate('/')
    } catch (err) {
      setError('Email o contraseña incorrectos.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGuest = async () => {
    setGuestLoading(true)
    setError(null)
    try {
      await auth.continueAsGuest()
      navigate('/')
    } catch (err) {
      setError('No se pudo continuar sin cuenta. Intenta de nuevo.')
      setGuestLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-center font-display text-3xl text-ink">
          Loopie
        </h1>
        <p className="mb-8 text-center text-sm text-ink/60">
          Inicia sesión para ver tus proyectos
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
            autoComplete="current-password"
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
            {isSubmitting ? 'Entrando...' : 'Iniciar sesión'}
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link
            to="/recuperar-contrasena"
            className="text-sm text-ink/60 hover:text-ink hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <div className="mt-6 flex items-center gap-3 text-xs text-ink/40">
          <span className="h-px flex-1 bg-ink/10" />
          o
          <span className="h-px flex-1 bg-ink/10" />
        </div>

        <button
          type="button"
          onClick={handleGuest}
          disabled={guestLoading}
          className="mt-6 w-full rounded-full border border-ink/15 py-2.5 text-sm font-medium text-ink transition hover:border-ink/30 disabled:opacity-50"
        >
          {guestLoading ? 'Entrando...' : 'Continuar sin cuenta'}
        </button>

        <p className="mt-8 text-center text-sm text-ink/60">
          ¿No tienes cuenta?{' '}
          <Link
            to="/registro"
            className="font-medium text-ink hover:underline"
          >
            Regístrate
          </Link>
        </p>
      </div>
    </div>
  )
}

export default LoginPage
