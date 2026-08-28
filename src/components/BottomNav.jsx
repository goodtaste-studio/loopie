import { Link } from 'react-router-dom'

// Única fuente del nav inferior — antes P1, P2 y el Contador libre tenían
// cada uno su propia copia casi idéntica, y la de P2 se quedó con
// "Contador" como <span> muerto (no tenía el `to="/contador"` de las
// otras dos) sin que nadie lo notara al no compararse entre sí.
const TABS = [
  { id: 'proyectos', to: '/', label: 'Proyectos', shape: 'rounded-[5px]' },
  { id: 'contador', to: '/contador', label: 'Contador', shape: 'rounded-full' },
  { id: 'ajustes', to: '/ajustes', label: 'Ajustes', shape: 'rounded-[3px]' },
]

// `active` es opcional: en P1 y el Contador libre marca su propia pestaña;
// en P2 (que no es ninguna de las tres) se omite y las tres quedan como
// enlaces normales, ninguna resaltada.
function BottomNav({ active }) {
  return (
    <div className="flex shrink-0 justify-around border-t border-ink/10 bg-bone px-0 pb-6 pt-3 font-ui text-[10px] uppercase tracking-wide">
      {TABS.map((tab) => {
        const isActive = tab.id === active
        const className = `flex flex-col items-center gap-[5px] ${isActive ? 'font-bold text-ink' : 'text-ink/40'}`
        const icon = (
          <span className={`h-5 w-5 ${tab.shape} ${isActive ? 'bg-ink' : 'border-2 border-ink'}`} />
        )
        if (isActive) {
          return (
            <span key={tab.id} className={className}>
              {icon}
              {tab.label}
            </span>
          )
        }
        return (
          <Link key={tab.id} to={tab.to} aria-label={tab.label} className={className}>
            {icon}
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}

export default BottomNav
