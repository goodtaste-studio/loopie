import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConfirmPasswordField, PasswordField, SubmitButton } from '../components/AuthFormControls'
import {
  isInvalidCredentialsError,
  isRateLimitError,
  CURRENT_PASSWORD_INCORRECT_MESSAGE,
  PASSWORD_HELP_MESSAGE,
  PASSWORD_MIN_LENGTH,
  PASSWORDS_DONT_MATCH_MESSAGE,
  RATE_LIMIT_MESSAGE,
} from '../lib/authErrors'

function ChangePasswordPage({ auth }) {
  const navigate = useNavigate()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [confirmTouched, setConfirmTouched] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [currentError, setCurrentError] = useState(null)
  const [error, setError] = useState(null)

  const passwordsMatch = confirm.length > 0 && confirm === password
  const showMismatch = confirmTouched && confirm.length > 0 && !passwordsMatch
  const confirmError = showMismatch ? PASSWORDS_DONT_MATCH_MESSAGE : null
  const canSubmit =
    current.length > 0 && password.length >= PASSWORD_MIN_LENGTH && passwordsMatch

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting || !canSubmit) return
    setIsSubmitting(true)
    setCurrentError(null)
    setError(null)
    try {
      await auth.changePassword(current, password)
      navigate('/cuenta')
    } catch (err) {
      if (isInvalidCredentialsError(err)) {
        setCurrentError(CURRENT_PASSWORD_INCORRECT_MESSAGE)
      } else if (isRateLimitError(err)) {
        setError(RATE_LIMIT_MESSAGE)
      } else {
        setError('No se pudo cambiar la contraseña. Intenta de nuevo.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
        <div className="flex items-center gap-3 px-5 pt-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/cuenta')}
            aria-label="Volver a Cuenta"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[17px] w-[17px]"
            >
              <polyline points="15 5 8 12 15 19" />
            </svg>
          </button>
          <span className="font-ui text-[13px] font-medium text-[#6F675D]">Cuenta</span>
        </div>

        <div className="flex flex-1 flex-col px-6 pb-8 pt-6 sm:px-8">
          <h1 className="mb-[30px] font-journal text-[31px] font-semibold leading-[1.08] tracking-[-0.01em] text-ink">
            Cambiar contraseña
          </h1>

          <form onSubmit={handleSubmit}>
            <PasswordField
              label="Contraseña actual"
              value={current}
              onChange={(event) => {
                setCurrent(event.target.value)
                if (currentError) setCurrentError(null)
                if (error) setError(null)
              }}
              autoComplete="current-password"
              error={currentError}
            />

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
              label="Repite la nueva"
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
              Guardar cambios
            </SubmitButton>
          </form>
        </div>
      </div>
    </div>
  )
}

export default ChangePasswordPage
