import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BackButton, EmailField, SubmitButton } from '../components/AuthFormControls'
import {
  isInvalidEmailError,
  isRateLimitError,
  EMAIL_FORMAT_RE,
  EMAIL_SEND_FAILED_MESSAGE,
  EMAIL_FORMAT_ERROR_MESSAGE,
  RATE_LIMIT_MESSAGE,
} from '../lib/authErrors'

function EnvelopeIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[34px] w-[34px]"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <polyline points="3.5 7 12 13 20.5 7" />
    </svg>
  )
}

function ForgotPasswordPage({ auth }) {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)

  const canSubmit = EMAIL_FORMAT_RE.test(email.trim())

  // Nunca revela si la cuenta existe: cualquier resultado de
  // resetPasswordForEmail que no sea un error de formato/red/rate-limit
  // pasa a "enviado" — Supabase ya se comporta así por defecto (responde
  // igual exista o no la cuenta), esto solo evita que un catch mal hecho
  // lo delate.
  const send = async () => {
    try {
      await auth.requestPasswordReset(email.trim())
      setSent(true)
      return true
    } catch (err) {
      if (isInvalidEmailError(err)) {
        setError(EMAIL_FORMAT_ERROR_MESSAGE)
      } else if (isRateLimitError(err)) {
        setError(RATE_LIMIT_MESSAGE)
      } else {
        setError(EMAIL_SEND_FAILED_MESSAGE)
      }
      return false
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting || !canSubmit) return
    setIsSubmitting(true)
    setError(null)
    await send()
    setIsSubmitting(false)
  }

  const handleResend = async () => {
    if (isResending) return
    setIsResending(true)
    setError(null)
    await send()
    setIsResending(false)
  }

  if (sent) {
    return (
      <div className="brand-v2 flex min-h-screen flex-col bg-bone">
        <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
          <div className="px-5 pt-4 sm:px-6">
            <BackButton />
          </div>

          <div className="flex flex-1 flex-col items-center justify-center px-8 pb-10 text-center">
            <span className="mb-7 flex h-[76px] w-[76px] items-center justify-center rounded-full bg-ink/[0.08] text-ink">
              <EnvelopeIcon />
            </span>
            <h2 className="mb-4 font-journal text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
              Revisa tu correo
            </h2>
            <p className="mb-2 max-w-[32ch] font-ui text-[14.5px] leading-[1.55] text-[#5A544C]">
              Si <b className="font-bold text-ink">{email.trim()}</b> tiene cuenta, ya va en
              camino el enlace de recuperación.
            </p>
            <p className="mb-10 max-w-[30ch] font-ui text-[12.5px] leading-[1.5] text-[#8A837A]">
              Caduca en 1 hora. Si no aparece, echa un ojo a spam.
            </p>

            {error && <p className="mb-4 font-ui text-[13px] text-danger-deep">{error}</p>}

            <a
              href="mailto:"
              className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition hover:scale-[1.01] active:scale-95"
            >
              Abrir la app de correo
            </a>
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="mt-5 font-ui text-[13px] text-[#5A544C] disabled:opacity-60"
            >
              ¿No te ha llegado?{' '}
              <span className="font-bold text-ink">
                {isResending ? 'Reenviando…' : 'Reenviar'}
              </span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
        <div className="px-5 pt-4 sm:px-6">
          <BackButton />
        </div>

        <div className="flex flex-1 flex-col px-6 pb-8 pt-5 sm:px-8">
          <span className="mb-[38px] font-signature text-[30px] font-semibold leading-none tracking-[-0.02em] text-ink">
            loopie
          </span>

          <h1 className="mb-3 font-journal text-[33px] font-semibold leading-[1.06] tracking-[-0.01em] text-ink">
            Le pasa a cualquiera
          </h1>
          <p className="mb-[30px] font-ui text-sm leading-[1.5] text-[#5A544C]">
            Escribe tu email y te mandamos un enlace de recuperación para poner una contraseña
            nueva.
          </p>

          <form onSubmit={handleSubmit}>
            <EmailField
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (error) setError(null)
              }}
              error={error}
              placeholder="ana@ovillo.es"
            />

            <SubmitButton canSubmit={canSubmit} isSubmitting={isSubmitting} loadingLabel="Enviando…">
              Enviar enlace
            </SubmitButton>
          </form>

          <div className="min-h-4 flex-1" />

          <p className="text-center font-ui text-[13.5px] text-[#5A544C]">
            ¿Te acordaste?{' '}
            <Link to="/login" className="font-bold text-ink">
              Volver a iniciar sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default ForgotPasswordPage
