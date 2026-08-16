import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

// Piezas compartidas entre LoginPage y RegisterPage — el handoff "Loopie
// Auth Login Registro" usa el mismo lenguaje visual (input, botón Google,
// botón principal de 3 estados, alerta de error) en ambas pantallas.

export function BackButton() {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => navigate(-1)}
      aria-label="Volver"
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
  )
}

export function FieldLabel({ children }) {
  return (
    <label className="mb-2 block font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">
      {children}
    </label>
  )
}

// Icono círculo-exclamación compartido por el error de campo y la alerta
// global "credenciales incorrectas" — el mismo glifo, dos contextos.
function WarningIcon({ className }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="8" x2="12" y2="13" />
      <line x1="12" y1="16.5" x2="12" y2="16.5" />
    </svg>
  )
}

function ClockIcon({ className }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 13.5" />
    </svg>
  )
}

// Mensaje de error de UN campo concreto (formato inválido, ya
// registrado) — vive pegado bajo ese input, nunca como alerta global.
export function FieldError({ children }) {
  return (
    <p className="mb-4 flex items-start gap-1.5 pl-0.5 font-ui text-[12.5px] leading-[1.4] text-danger-deep">
      <WarningIcon className="mt-px h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

// Alerta transversal (credenciales, red, rate-limit) — sobre el
// formulario entero, no bajo un campo: el fallo no es de un dato
// concreto. `icon`: 'warning' (default) | 'clock' (rate-limit).
export function ErrorAlert({ message, icon = 'warning' }) {
  const Icon = icon === 'clock' ? ClockIcon : WarningIcon
  return (
    <div className="mb-[22px] flex items-start gap-[11px] rounded-[14px] border-[1.5px] border-danger/40 bg-danger/[0.09] px-[14px] py-[13px]">
      <Icon className="mt-px h-[18px] w-[18px] shrink-0 text-danger" />
      <p className="font-ui text-[13px] leading-[1.4] text-danger-deep">{message}</p>
    </div>
  )
}

// `paper` del handoff es el mismo #FFFDF7 que ya existe como `--color-surface`
// (mismo propósito: fondo de inputs/tarjetas, distinto del bone de fondo de
// pantalla) — se reutiliza el token en vez de duplicar el valor con otro nombre.
const INPUT_BASE =
  'flex h-[54px] items-center rounded-[14px] border-[1.5px] bg-surface px-4 transition'

function inputStateClass(error) {
  return error
    ? 'border-danger focus-within:shadow-[0_0_0_3px_rgba(168,54,42,0.14)]'
    : 'border-ink/20 focus-within:border-ink focus-within:shadow-[0_0_0_3px_rgba(58,52,46,0.12)]'
}

export function EmailField({ value, onChange, onBlur, error, placeholder }) {
  return (
    <div className="mb-4">
      <FieldLabel>Email</FieldLabel>
      <div className={`${INPUT_BASE} ${inputStateClass(error)}`}>
        <input
          type="email"
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete="email"
          required
          className="w-full bg-transparent font-ui text-[15px] text-ink placeholder:text-ink/40 focus:outline-none"
        />
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}

export function PasswordField({
  label = 'Contraseña',
  value,
  onChange,
  autoComplete,
  error,
  placeholder,
  help,
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="mb-4">
      <FieldLabel>{label}</FieldLabel>
      <div className={`${INPUT_BASE} py-0 pr-1.5 ${inputStateClass(error)}`}>
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
          className="flex-1 bg-transparent font-ui text-base tracking-[0.05em] text-ink placeholder:text-ink/40 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          className="flex min-h-11 shrink-0 items-center px-3 font-ui text-xs font-bold text-ink"
        >
          {visible ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      {typeof error === 'string' || (error && typeof error === 'object') ? (
        // Mensaje de error propio del campo (Registro no lo usa hoy, pero
        // queda disponible). `error` también puede ser un booleano puro
        // (ver Login): solo pinta el borde/anillo danger, el mensaje ya
        // vive en la alerta global ambigua — no duplicar aquí.
        <FieldError>{error}</FieldError>
      ) : (
        help && <p className="mt-2 pl-0.5 font-ui text-[11.5px] text-[#7A736A]">{help}</p>
      )}
    </div>
  )
}

// Campo "repite la contraseña" — patrón visual distinto de PasswordField:
// sin toggle Mostrar/Ocultar (el handoff de Recuperación/Cuenta no lo
// lleva en este campo), con un check en tinta cuando coincide en vivo
// mientras se escribe. En reposo (vacío) no muestra ni check ni error —
// el feedback solo aparece una vez que hay algo que comparar.
export function ConfirmPasswordField({ label = 'Repite la contraseña', value, onChange, onBlur, error, isMatch }) {
  return (
    <div className="mb-4">
      <FieldLabel>{label}</FieldLabel>
      <div className={`${INPUT_BASE} ${inputStateClass(error)}`}>
        <input
          type="password"
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          autoComplete="new-password"
          required
          className="flex-1 bg-transparent font-ui text-base tracking-[0.05em] text-ink placeholder:text-ink/40 focus:outline-none"
        />
        {!error && isMatch && (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-[18px] w-[18px] shrink-0 text-ink"
          >
            <polyline points="4 12.5 9.5 18 20 6" />
          </svg>
        )}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  )
}

export function Divider({ children }) {
  return (
    <div className="mb-[22px] flex items-center gap-3">
      <span className="h-[1.5px] flex-1 bg-ink/15" />
      <span className="shrink-0 whitespace-nowrap font-ui text-[11px] tracking-[0.04em] text-[#8A837A]">
        {children}
      </span>
      <span className="h-[1.5px] flex-1 bg-ink/15" />
    </div>
  )
}

// Identidad de terceros: SIN color de marca (nunca lima), fondo blanco
// fijo, logo "G" oficial multicolor — Google Branding Guidelines.
export function GoogleButton({ onClick, disabled, children = 'Continuar con Google' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mb-5 flex h-[54px] w-full items-center justify-center gap-3 rounded-[14px] border-[1.5px] border-ink/[0.22] bg-white font-ui text-[15px] font-medium text-ink shadow-[0_1px_2px_rgba(58,52,46,0.06)] transition hover:bg-ink/[0.02] disabled:opacity-60"
    >
      <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
      {children}
    </button>
  )
}

export function SubmitButton({ canSubmit, isSubmitting, loadingLabel, children }) {
  const active = canSubmit && !isSubmitting
  return (
    <button
      type="submit"
      disabled={!canSubmit || isSubmitting}
      className={`flex h-14 w-full items-center justify-center gap-2.5 rounded-full font-ui text-[15px] font-bold transition ${
        canSubmit || isSubmitting
          ? 'bg-lime text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)]'
          : 'bg-ink/[0.12] text-ink/40'
      } ${active ? 'hover:scale-[1.01] active:scale-95' : ''}`}
    >
      {isSubmitting && (
        <span className="h-[17px] w-[17px] shrink-0 animate-spin rounded-full border-[2.4px] border-ink/30 border-t-ink" />
      )}
      {isSubmitting ? loadingLabel : children}
    </button>
  )
}
