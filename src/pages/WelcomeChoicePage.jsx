import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { markOnboardingChoiceMade } from '../lib/onboardingChoice'

// Pantalla de decisión del primer arranque (handoff `3A`, versión final).
// Los tres destinos reutilizan pantallas ya existentes — esta pantalla no
// lleva ningún formulario propio, solo decide a cuál ir. `onChoiceMade` la
// desmonta en el padre (RequireSession) en cuanto se elige cualquier
// opción, para que no reaparezca en un re-render posterior de esta misma
// sesión mientras `continueAsGuest` todavía está resolviendo.
function WelcomeChoicePage({ onContinueGuest, onChoiceMade }) {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  const chooseGuest = async () => {
    if (loading) return
    setLoading(true)
    markOnboardingChoiceMade()
    onChoiceMade()
    try {
      await onContinueGuest()
      navigate('/')
    } catch {
      setLoading(false)
    }
  }

  const chooseLink = () => {
    markOnboardingChoiceMade()
    onChoiceMade()
  }

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex flex-col bg-ink px-6 pb-10 pt-14 sm:px-8">
        <div className="mb-10 flex items-center gap-4">
          <span className="shrink-0 font-signature text-[28px] font-semibold leading-none tracking-[-0.02em] text-lime">
            loopie
          </span>
          <span className="h-px flex-1 bg-bone/25" />
        </div>
        <h1 className="font-journal text-[38px] font-semibold leading-[1.08] tracking-[-0.01em] text-bone">
          Empieza a contar vueltas ya.
        </h1>
      </div>

      <div className="flex flex-1 flex-col justify-center px-6 pb-10 pt-8 sm:px-8">
        <button
          type="button"
          onClick={chooseGuest}
          disabled={loading}
          className="flex h-14 w-full items-center justify-center rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98] disabled:opacity-60"
        >
          {loading ? 'Entrando…' : 'Continuar sin cuenta'}
        </button>
        <p className="mt-2.5 text-center font-ui text-[12.5px] text-[#8A837A]">
          Tus proyectos se guardan solo en este móvil.
        </p>

        <Link
          to="/registro"
          onClick={chooseLink}
          className="mt-5 flex h-14 w-full items-center justify-center rounded-full border-[1.5px] border-ink font-ui text-[15px] font-bold text-ink transition active:scale-[0.98]"
        >
          Crear cuenta
        </Link>

        <div className="my-7 h-px bg-ink/10" />

        <p className="text-center font-ui text-[13.5px] text-[#5A544C]">
          Ya tengo cuenta —{' '}
          <Link to="/login" onClick={chooseLink} className="font-bold text-ink underline">
            Iniciar sesión
          </Link>
        </p>
      </div>
    </div>
  )
}

export default WelcomeChoicePage
