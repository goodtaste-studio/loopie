// Marca si esta instalación ya pasó por la pantalla de decisión inicial
// (Continuar sin cuenta / Crear cuenta / Iniciar sesión) — ver
// WelcomeChoicePage.jsx. Vive en localStorage, no en Supabase: es un
// estado del dispositivo, no de la cuenta. Si localStorage falla (modo
// privado, cuota agotada), asumimos que la decisión ya se tomó — el
// arranque guest-first de siempre es un fallback razonable, no bloqueamos
// la app por esto.
const KEY = 'loopie-onboarding-choice-made'

export function hasMadeOnboardingChoice() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return true
  }
}

export function markOnboardingChoiceMade() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // No-op — el peor caso es que la pantalla de decisión reaparezca.
  }
}
