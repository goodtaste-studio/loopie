import { useNavigate } from 'react-router-dom'
import BottomNav from '../components/BottomNav'

function PersonIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  )
}

function PaletteIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      <path d="M12 21a9 9 0 1 1 0-18c4.97 0 9 3.5 9 7.5 0 2.49-2.01 3.5-4 3.5h-1.5a1.5 1.5 0 0 0-1 2.6c.3.3.5.7.5 1.2 0 1.2-1.34 2.2-3 3.2Z" />
      <circle cx="7.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="10.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function SlidersIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2.2" fill="currentColor" stroke="none" />
      <circle cx="8" cy="17" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px] shrink-0 text-[#8A837A]">
      <polyline points="9 6 15 12 9 18" />
    </svg>
  )
}

function SettingsRow({ icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-[14px] px-[18px] py-[17px] text-left transition hover:bg-ink/[0.03]"
    >
      <span className="text-ink">{icon}</span>
      <span className="flex-1 font-ui text-[15px] font-medium text-ink">{label}</span>
      <ChevronIcon />
    </button>
  )
}

// Hub de nivel de pestaña (handoff `06-Ajustes-Categorias`): Cuenta y
// Categorías son secciones hermanas del mismo nivel, no una anidada
// dentro de la otra — esta pantalla solo lista, no lleva contenido de
// ninguna de las dos secciones.
function SettingsHubPage() {
  const navigate = useNavigate()

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
        <div className="px-6 pb-3 pt-7 sm:px-8">
          <h1 className="font-journal text-[30px] font-semibold leading-none tracking-[-0.01em] text-ink">
            Ajustes
          </h1>
        </div>

        <div className="flex flex-1 flex-col px-6 pb-6 pt-1.5 sm:px-8">
          <div className="divide-y divide-ink/[0.07] overflow-hidden rounded-[18px] border-[1.5px] border-ink/[0.14] bg-surface">
            <SettingsRow icon={<PersonIcon />} label="Cuenta" onClick={() => navigate('/cuenta')} />
            <SettingsRow icon={<PaletteIcon />} label="Categorías" onClick={() => navigate('/ajustes/categorias')} />
            <SettingsRow icon={<SlidersIcon />} label="Preferencias" onClick={() => navigate('/ajustes/preferencias')} />
          </div>
        </div>
      </div>

      <BottomNav active="ajustes" />
    </div>
  )
}

export default SettingsHubPage
