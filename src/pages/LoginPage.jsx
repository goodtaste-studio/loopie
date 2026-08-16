import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BackButton,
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
  RATE_LIMIT_MESSAGE,
  isInvalidCredentialsError,
  isRateLimitError,
} from '../lib/authErrors'

function LoginPage({ auth }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [emailError, setEmailError] = useState(null)
  const [formError, setFormError] = useState(null)

  const canSubmit = EMAIL_FORMAT_RE.test(email.trim()) && password.length > 0

  const handleEmailChange = (event) => {
    setEmail(event.target.value)
    if (emailError) setEmailError(null)
    if (formError) setFormError(null)
  }

  const handleEmailBlur = () => {
    if (email.trim() && !EMAIL_FORMAT_RE.test(email.trim())) {
      setEmailError(EMAIL_FORMAT_ERROR_MESSAGE)
    }
  }

  const handlePasswordChange = (event) => {
    setPassword(event.target.value)
    if (formError) setFormError(null)
  }

  // `allowLink: false` a propósito: "iniciar sesión" es entrar a una cuenta
  // YA EXISTENTE, nunca convierte la sesión invitada actual en ella (ver
  // useAuth.js) — si hay proyectos de invitada sin cuenta, se quedan en esa
  // sesión anónima, no se mezclan con la cuenta ajena a la que se entra.
  const handleGoogle = async () => {
    setGoogleLoading(true)
    setFormError(null)
    try {
      await auth.signInWithGoogle('/', { allowLink: false })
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
      await auth.signIn(email.trim(), password)
      navigate('/')
    } catch (err) {
      if (isRateLimitError(err)) {
        setFormError({ message: RATE_LIMIT_MESSAGE, icon: 'clock' })
      } else if (isInvalidCredentialsError(err)) {
        // Ambiguo a propósito (no revela si falla el email o la
        // contraseña) — por seguridad, mismo copy que el handoff. Además
        // del aviso global, el campo Contraseña también se marca en
        // danger (no el Email) — así lo pinta el mockup para este caso
        // concreto, a diferencia de red/rate-limit que no son culpa de
        // un dato del formulario.
        setFormError({
          message:
            'Ese email y esa contraseña no se entienden. Revísalos y pruébalo otra vez.',
          icon: 'warning',
          highlightPassword: true,
        })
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
        <div className="px-5 pt-4 sm:px-6">
          <BackButton />
        </div>

        <div className="flex flex-1 flex-col px-6 pb-8 pt-5 sm:px-8">
          <span className="mb-[38px] font-signature text-[30px] font-semibold leading-none tracking-[-0.02em] text-ink">
            loopie
          </span>

          <h1 className="mb-2.5 font-journal text-[34px] font-semibold leading-[1.05] tracking-[-0.01em] text-ink">
            Bienvenida de vuelta
          </h1>
          <p className="mb-[30px] font-ui text-sm leading-[1.5] text-[#5A544C]">
            Tus proyectos están justo donde los dejaste.
          </p>

          <GoogleButton onClick={handleGoogle} disabled={googleLoading || isSubmitting} />

          <Divider>o continúa con email</Divider>

          {formError && <ErrorAlert message={formError.message} icon={formError.icon} />}

          <form onSubmit={handleSubmit}>
            <EmailField
              value={email}
              onChange={handleEmailChange}
              onBlur={handleEmailBlur}
              error={emailError}
              placeholder="ana@ovillo.es"
            />

            <PasswordField
              value={password}
              onChange={handlePasswordChange}
              autoComplete="current-password"
              error={formError?.highlightPassword}
            />

            <div className="mb-[30px] text-right">
              <Link
                to="/recuperar-contrasena"
                className="font-ui text-[13px] font-bold text-[#5A544C] hover:text-ink"
              >
                ¿No te acuerdas de la contraseña?
              </Link>
            </div>

            <SubmitButton
              canSubmit={canSubmit}
              isSubmitting={isSubmitting}
              loadingLabel="Entrando…"
            >
              Iniciar sesión
            </SubmitButton>
          </form>

          <div className="min-h-4 flex-1" />

          <p className="text-center font-ui text-[13.5px] text-[#5A544C]">
            ¿Aún no tienes cuenta?{' '}
            <Link to="/registro" className="font-bold text-ink">
              Regístrate
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
