// Predicados sobre errores de Supabase Auth, compartidos entre
// RegisterPage/LoginPage — cada pantalla decide dónde renderizar el
// mensaje (inline de campo vs alerta global), pero la detección del tipo
// de error es la misma en ambas.
export function isRateLimitError(error) {
  const message = error?.message ?? ''
  return (
    error?.status === 429 ||
    error?.code === 'over_email_send_rate_limit' ||
    error?.code === 'over_request_rate_limit' ||
    /rate limit/i.test(message)
  )
}

// Códigos/mensajes reales confirmados contra el proyecto de Supabase (no
// solo documentación): `updateUser` sobre sesión anónima con un email ya
// usado devuelve `code: 'email_exists'`, mensaje "A user with this email
// address has already been registered" — el "been" de en medio rompe un
// regex ingenuo tipo /already registered/, de ahí el `.*` y el chequeo de
// `code` como vía principal (más estable que parsear el mensaje).
export function isAlreadyRegisteredError(error) {
  const message = error?.message ?? ''
  return (
    error?.code === 'email_exists' ||
    error?.code === 'user_already_exists' ||
    /already.*(registered|exists)/i.test(message)
  )
}

export function isInvalidCredentialsError(error) {
  const message = error?.message ?? ''
  return (
    error?.code === 'invalid_credentials' ||
    /invalid login credentials/i.test(message)
  )
}

// Confirmado en vivo: Supabase devuelve `code: 'email_address_invalid'`
// cuando su propio validador rechaza el dominio (ej. "example.com") — vía
// resetPasswordForEmail, pero es el mismo código en cualquier endpoint de
// Auth. Distinto de EMAIL_FORMAT_RE, que solo comprueba sintaxis en el
// cliente antes de llegar a pedir nada al servidor.
export function isInvalidEmailError(error) {
  const message = error?.message ?? ''
  return (
    error?.code === 'email_address_invalid' ||
    /email.*invalid/i.test(message)
  )
}

// No reproducido en vivo contra un token de recuperación real caducado
// (no es reproducible sin esperar la expiración real) — se apoya en el
// nombre de error y el mensaje que documenta supabase-js para sesión
// ausente/caducada. Con el guard de ResetPasswordPage (que ya comprueba
// `isPasswordRecovery` antes de mostrar el formulario) este caso solo
// puede darse si la sesión caduca mientras la usuaria la rellena.
export function isSessionExpiredError(error) {
  const message = error?.message ?? ''
  return (
    error?.name === 'AuthSessionMissingError' ||
    /session.*(missing|expired|invalid)/i.test(message)
  )
}

// Regla única de contraseña (handoff "Recuperación de acceso y Cuenta"):
// mínimo 8 caracteres + confirmación, en Restablecer y Cambiar contraseña.
// Registro se queda con su validación actual a propósito — sin campo de
// confirmación todavía — hasta que tenga su propio mockup actualizado.
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_HELP_MESSAGE = 'Mínimo 8 caracteres.'
export const PASSWORDS_DONT_MATCH_MESSAGE = 'Estas dos no son iguales. Míralas otra vez.'
export const CURRENT_PASSWORD_INCORRECT_MESSAGE = 'Esa no es tu contraseña actual.'

export const RATE_LIMIT_MESSAGE =
  'Demasiados intentos seguidos. Respira un momento y prueba en un minuto.'
export const GENERIC_ERROR_MESSAGE =
  'No hemos podido conectar. Comprueba tu conexión y vuelve a intentarlo.'
export const EMAIL_FORMAT_ERROR_MESSAGE =
  'A eso le falta algo. Revisa que esté completo (tú@correo.com).'
export const EMAIL_SEND_FAILED_MESSAGE =
  'No se pudo enviar el correo. Intenta de nuevo en unos minutos.'
export const SESSION_EXPIRED_MESSAGE =
  'El enlace ha caducado mientras rellenabas el formulario. Solicita uno nuevo.'

export const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
