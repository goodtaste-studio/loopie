import { useNavigate } from 'react-router-dom'
import BottomNav from '../components/BottomNav'

function BackIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]">
      <polyline points="15 5 8 12 15 19" />
    </svg>
  )
}

function Switch({ on, onToggle, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className={`flex h-8 w-[54px] shrink-0 items-center rounded-full p-[3px] transition-colors ${
        on ? 'justify-end bg-ink' : 'justify-start bg-ink/[0.18]'
      }`}
    >
      <span className="h-[26px] w-[26px] rounded-full bg-surface shadow-[0_2px_5px_rgba(58,52,46,0.22)]" />
    </button>
  )
}

// Un único control por ahora (handoff "Loopie Cronometro y
// Preferencias"): el interruptor nace apagado — decisión consciente de
// no exponer el cronómetro a quien no lo pidió, aunque eso baje la
// adopción.
function PreferencesPage({ timerEnabled, onSetTimerEnabled }) {
  const navigate = useNavigate()

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
        <div className="flex items-center gap-3 px-5 pt-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/ajustes')}
            aria-label="Volver a Ajustes"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
          >
            <BackIcon />
          </button>
          <span className="font-ui text-[13px] font-medium text-[#6F675D]">Ajustes</span>
        </div>

        <div className="flex flex-1 flex-col px-6 pb-8 pt-6 sm:px-8">
          <h1 className="mb-7 font-journal text-[31px] font-semibold leading-[1.08] tracking-[-0.01em] text-ink">
            Preferencias
          </h1>

          <div className="rounded-[18px] border-[1.5px] border-ink/[0.14] bg-surface p-5">
            <div className="flex items-center gap-4">
              <span className="flex-1 font-ui text-[15px] font-medium text-ink">
                Cronómetro en el contador
              </span>
              <Switch
                on={timerEnabled}
                onToggle={() => onSetTimerEnabled(!timerEnabled)}
                label="Cronómetro en el contador"
              />
            </div>
            <p className="mt-3 font-ui text-[13px] leading-[1.5] text-[#8A837A]">
              Mide el tiempo que pasas en el contador de un proyecto. Lo pones en marcha y lo
              paras tú; si lo apagas, no aparece.
            </p>
          </div>
        </div>
      </div>

      <BottomNav active="ajustes" />
    </div>
  )
}

export default PreferencesPage
