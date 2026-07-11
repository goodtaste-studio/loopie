import { useState } from 'react'
import { Link } from 'react-router-dom'

const inputClass =
  'w-full rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none'

function ForgotPasswordPage({ auth }) {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setError(null)
    try {
      await auth.requestPasswordReset(email.trim())
      setSent(true)
    } catch (err) {
      setError('No se pudo enviar el correo. Intenta de nuevo.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-center font-display text-3xl text-ink">
          Recuperar contraseña
        </h1>

        {sent ? (
          <p className="mt-6 text-center text-sm text-ink/60">
            Si existe una cuenta con ese correo, te enviamos un enlace para
            restablecer tu contraseña.
          </p>
        ) : (
          <>
            <p className="mb-8 mt-2 text-center text-sm text-ink/60">
              Te enviaremos un enlace para crear una nueva contraseña.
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

              {error && (
                <p className="text-center text-sm text-brand-red">{error}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-50"
              >
                {isSubmitting ? 'Enviando...' : 'Enviar enlace'}
              </button>
            </form>
          </>
        )}

        <p className="mt-8 text-center text-sm text-ink/60">
          <Link to="/login" className="font-medium text-ink hover:underline">
            Volver a iniciar sesión
          </Link>
        </p>
      </div>
    </div>
  )
}

export default ForgotPasswordPage
