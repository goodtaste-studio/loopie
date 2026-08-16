import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ConfirmPasswordField, PasswordField, SubmitButton } from '../components/AuthFormControls'
import {
  isRateLimitError,
  isSessionExpiredError,
  PASSWORD_HELP_MESSAGE,
  PASSWORD_MIN_LENGTH,
  PASSWORDS_DONT_MATCH_MESSAGE,
  RATE_LIMIT_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
} from '../lib/authErrors'

function ClockIcon() {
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
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 13.5" />
    </svg>
  )
}

function ResetPasswordPage({ auth }) {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [confirmTouched, setConfirmTouched] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const passwordsMatch = confirm.length > 0 && confirm === password
  const showMismatch = confirmTouched && confirm.length > 0 && !passwordsMatch
  const confirmError = showMismatch ? PASSWORDS_DONT_MATCH_MESSAGE : null
  const canSubmit = password.length >= PASSWORD_MIN_LENGTH && passwordsMatch

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting || !canSubmit) return
    setIsSubmitting(true)
    setError(null)
    try {
      await auth.updatePassword(password)
      navigate('/')
    } catch (err) {
      if (isSessionExpiredError(err)) {
        setError(SESSION_EXPIRED_MESSAGE)
      } else if (isRateLimitError(err)) {
        setError(RATE_LIMIT_MESSAGE)
      } else {
        setError('No se pudo actualizar la contraseña. Intenta de nuevo.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  if (auth.loading) {
    return (
      <div className="brand-v2 flex min-h-screen items-center justify-center bg-bone px-4 text-center">
        <p className="font-ui text-sm text-ink/60">Cargando...</p>
      </div>
    )
  }

  // No basta con "hay sesión": una sesión anónima de invitada también
  // tiene userId, así que entrar directo a esta URL sin pasar por el
  // enlace del email pasaba un chequeo así y dejaba rellenar el formulario
  // entero para fallar recién al final. `isPasswordRecovery` solo se
  // activa con el evento 'PASSWORD_RECOVERY' que dispara Supabase al
  // procesar un enlace de recuperación real (ver useAuth.js) — caducado a
  // 1h o ya usado, nunca llega a dispararse.
  if (!auth.isPasswordRecovery) {
    return (
      <div className="brand-v2 flex min-h-screen flex-col bg-bone">
        <div className="flex w-full flex-1 flex-col items-center justify-center px-8 pb-10 text-center lg:mx-auto lg:max-w-[440px]">
          <span className="mb-7 flex h-[76px] w-[76px] items-center justify-center rounded-full bg-danger/10 text-danger">
            <ClockIcon />
          </span>
          <h2 className="mb-4 font-journal text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
            Este enlace ya no vale
          </h2>
          <p className="mb-10 max-w-[32ch] font-ui text-[14.5px] leading-[1.55] text-[#5A544C]">
            Los enlaces de recuperación caducan en 1 hora y solo se pueden usar una vez. Pide uno
            nuevo y lo intentamos otra vez.
          </p>
          <Link
            to="/recuperar-contrasena"
            className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition hover:scale-[1.01] active:scale-95"
          >
            Pedir un enlace nuevo
          </Link>
          <Link to="/login" className="mt-5 font-ui text-[13px] font-bold text-ink">
            Volver a iniciar sesión
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
        <div className="flex flex-1 flex-col px-6 pb-8 pt-9 sm:px-8">
          <span className="mb-[34px] font-signature text-[30px] font-semibold leading-none tracking-[-0.02em] text-ink">
            loopie
          </span>

          <h1 className="mb-3 font-journal text-[33px] font-semibold leading-[1.06] tracking-[-0.01em] text-ink">
            Pon una nueva
          </h1>
          <p className="mb-[26px] font-ui text-sm leading-[1.5] text-[#5A544C]">
            Elige una contraseña que recuerdes esta vez. Con esto vuelves a entrar.
          </p>

          <form onSubmit={handleSubmit}>
            <PasswordField
              label="Nueva contraseña"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (error) setError(null)
              }}
              autoComplete="new-password"
              help={PASSWORD_HELP_MESSAGE}
            />

            <ConfirmPasswordField
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value)
                if (error) setError(null)
              }}
              onBlur={() => setConfirmTouched(true)}
              error={confirmError}
              isMatch={passwordsMatch}
            />

            {error && <p className="mb-4 font-ui text-[13px] text-danger-deep">{error}</p>}

            <SubmitButton canSubmit={canSubmit} isSubmitting={isSubmitting} loadingLabel="Guardando…">
              Guardar y entrar
            </SubmitButton>
          </form>
        </div>
      </div>
    </div>
  )
}

export default ResetPasswordPage
