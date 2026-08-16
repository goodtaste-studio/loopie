import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BackButton,
  ConfirmPasswordField,
  Divider,
  EmailField,
  ErrorAlert,
  GoogleButton,
  PasswordField,
  SubmitButton,
} from '../components/AuthFormControls'
import {
  EMAIL_FORMAT_ERROR_MESSAGE,
  EMAIL_FORMAT_RE,
  GENERIC_ERROR_MESSAGE,
  PASSWORD_HELP_MESSAGE,
  PASSWORD_MIN_LENGTH,
  PASSWORDS_DONT_MATCH_MESSAGE,
  RATE_LIMIT_MESSAGE,
  isAlreadyRegisteredError,
  isRateLimitError,
} from '../lib/authErrors'

function RegisterPage({ auth, projects = [] }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [confirmTouched, setConfirmTouched] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [emailError, setEmailError] = useState(null)
  const [formError, setFormError] = useState(null)

  const guestProjectCount = projects.length
  const willMigrateProjects = auth.isAnonymous && guestProjectCount > 0
  const passwordsMatch = confirm.length > 0 && confirm === password
  const showMismatch = confirmTouched && confirm.length > 0 && !passwordsMatch
  const confirmError = showMismatch ? PASSWORDS_DONT_MATCH_MESSAGE : null
  const canSubmit =
    EMAIL_FORMAT_RE.test(email.trim()) &&
    password.length >= PASSWORD_MIN_LENGTH &&
    passwordsMatch

  const handleEmailChange = (event) => {
    setEmail(event.target.value)
    if (emailError) setEmailError(null)
  }

  const handleEmailBlur = () => {
    if (email.trim() && !EMAIL_FORMAT_RE.test(email.trim())) {
      setEmailError(EMAIL_FORMAT_ERROR_MESSAGE)
    }
  }

  // "Vuelve a modo invitada": ya está en sesión anónima al llegar aquí
  // (Loopie es guest-first, ver App.jsx), así que esto es pura
  // navegación — no hace falta (ni conviene) volver a llamar a auth.
  const handleContinueAsGuest = () => {
    navigate('/')
  }

  const handleGoogle = async () => {
    setGoogleLoading(true)
    setFormError(null)
    try {
      await auth.signInWithGoogle('/exito')
    } catch (err) {
      setFormError(
        isRateLimitError(err)
          ? { message: RATE_LIMIT_MESSAGE, icon: 'clock' }
          : { message: GENERIC_ERROR_MESSAGE, icon: 'warning' },
      )
      setGoogleLoading(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting || !canSubmit) return

    setIsSubmitting(true)
    setEmailError(null)
    setFormError(null)
    try {
      await auth.signUpOrLink(email.trim(), password)
      navigate('/exito')
    } catch (err) {
      if (isAlreadyRegisteredError(err)) {
        setEmailError(
          <>
            Ese email ya tiene cuenta.{' '}
            <Link to="/login" className="font-bold underline">
              Inicia sesión
            </Link>
            .
          </>,
        )
      } else if (isRateLimitError(err)) {
        setFormError({ message: RATE_LIMIT_MESSAGE, icon: 'clock' })
      } else {
        setFormError({ message: GENERIC_ERROR_MESSAGE, icon: 'warning' })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
        <div className="flex items-center justify-between px-5 pt-3.5 sm:px-6">
          <BackButton />
          <button
            type="button"
            onClick={handleContinueAsGuest}
            className="font-ui text-[13px] font-medium text-[#6F675D] transition hover:text-ink"
          >
            Seguir sin cuenta
          </button>
        </div>

        <div className="flex flex-1 flex-col px-6 pb-8 pt-[26px] sm:px-8">
          <span className="mb-[34px] font-signature text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink">
            loopie
          </span>

          <h1 className="mb-3 font-journal text-[31px] font-semibold leading-[1.08] tracking-[-0.01em] text-ink">
            Guarda lo que ya has tejido
          </h1>

          {willMigrateProjects && (
            <p className="mb-[34px] flex items-center gap-2 font-ui text-sm leading-[1.4] text-[#5A544C]">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 shrink-0 text-ink"
              >
                <polyline points="4 12.5 9.5 18 20 6" />
              </svg>
              <span>
                {guestProjectCount === 1 ? 'Tu' : 'Tus'}{' '}
                <b className="font-bold text-ink">
                  {guestProjectCount} proyecto{guestProjectCount === 1 ? '' : 's'}
                </b>{' '}
                de esta sesión ya se {guestProjectCount === 1 ? 'queda' : 'quedan'}{' '}
                contigo.
              </span>
            </p>
          )}

          <GoogleButton onClick={handleGoogle} disabled={googleLoading || isSubmitting} />

          <Divider>o con tu email</Divider>

          {formError && <ErrorAlert message={formError.message} icon={formError.icon} />}

          <form onSubmit={handleSubmit}>
            <EmailField
              value={email}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}
              error={emailError}
              placeholder="tú@correo.com"
            />

            <PasswordField
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              help={PASSWORD_HELP_MESSAGE}
            />

            <ConfirmPasswordField
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              onBlur={() => setConfirmTouched(true)}
              error={confirmError}
              isMatch={passwordsMatch}
            />

            <SubmitButton
              canSubmit={canSubmit}
              isSubmitting={isSubmitting}
              loadingLabel="Creando tu cuenta…"
            >
              Crear cuenta
            </SubmitButton>

            <p className="mt-3.5 text-center font-ui text-[11px] leading-[1.5] text-[#8A837A]">
              Al crear la cuenta aceptas los{' '}
              <span className="underline">términos</span> y la{' '}
              <span className="underline">privacidad</span>.
            </p>
          </form>

          <div className="min-h-4 flex-1" />

          <p className="text-center font-ui text-[13.5px] text-[#5A544C]">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="font-bold text-ink">
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
