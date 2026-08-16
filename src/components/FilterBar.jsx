import { useState } from 'react'
import FilterPanel from './FilterPanel'

// Chips de "filtro rápido por estado" de Loopie P1 Lista v2 — un
// subconjunto deliberado de los 5 estados reales (sin Terminados ni
// Abandonados, menos frecuentes de filtrar día a día). "Todos" los sigue
// incluyendo a todos; para filtrar por Terminados/Abandonados sigue
// disponible "Abrir filtros" → Estado no está ahí, pero estos dos quedan
// accesibles simplemente no filtrando (Todos) y escaneando las secciones.
// Etiquetas propias de este chip (no las de STATUS_META): son un rótulo de
// grupo ("En marcha", plural "Pausados"), no el badge de estado en sí.
const QUICK_STATUS_FILTERS = [
  { status: 'en_progreso', label: 'En marcha' },
  { status: 'pausado', label: 'Pausados' },
  { status: 'sin_empezar', label: 'Sin empezar' },
]

function FilterBar({
  selectedStatus,
  onStatusChange,
  selectedCraftType,
  selectedRecipients,
  selectedPieceTypeIds,
  selectedDifficulties,
  sortMode,
  projects,
  pieceTypes,
  onApplyFilters,
}) {
  const [panelOpen, setPanelOpen] = useState(false)
  // Cuenta TODOS los ejes de filtro activos, estén o no ya visibles como
  // chip en esta fila — single-select (estado/técnica) suma 1 si no está en
  // su valor "todo" ('todos'/'todas'); multi-select (categoría/destinatario/
  // dificultad) suma una unidad por opción seleccionada. Orden no cuenta:
  // no filtra resultados, solo los reordena.
  const activeCount =
    (selectedStatus && selectedStatus !== 'todos' ? 1 : 0) +
    (selectedCraftType && selectedCraftType !== 'todas' ? 1 : 0) +
    selectedRecipients.length +
    selectedPieceTypeIds.length +
    selectedDifficulties.length

  return (
    <div className="brand-v2 flex items-center gap-2">
      <div className="flex flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => onStatusChange('todos')}
          className={`shrink-0 whitespace-nowrap rounded-full border-[1.5px] px-[11px] py-2 font-ui text-[11.5px] font-bold transition ${
            selectedStatus === 'todos'
              ? 'border-ink bg-ink text-bone'
              : 'border-ink/[0.22] bg-transparent text-ink hover:border-ink/40'
          }`}
        >
          Todos
        </button>
        {QUICK_STATUS_FILTERS.map(({ status, label }) => {
          const active = selectedStatus === status
          return (
            <button
              key={status}
              type="button"
              onClick={() => onStatusChange(status)}
              className={`shrink-0 whitespace-nowrap rounded-full border-[1.5px] px-[11px] py-2 font-ui text-[11.5px] font-bold transition ${
                active
                  ? 'border-ink bg-ink text-bone'
                  : 'border-ink/[0.22] bg-transparent text-ink hover:border-ink/40'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      <span
        aria-hidden="true"
        className="ml-1 h-7 w-px shrink-0 bg-ink/15"
      />

      <button
        type="button"
        onClick={() => setPanelOpen(true)}
        aria-label="Abrir filtros"
        className="relative ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink/[0.08] text-ink transition hover:bg-ink/[0.14] active:scale-95"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[19px] w-[19px]"
        >
          <polygon points="3 4 21 4 14 12.5 14 19 10 21 10 12.5 3 4" />
        </svg>
        {activeCount > 0 && (
          <span className="absolute right-[5px] top-[5px] flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-bone bg-ink px-1 font-ui text-[10px] font-bold text-bone">
            {activeCount}
          </span>
        )}
      </button>

      <FilterPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        projects={projects}
        pieceTypes={pieceTypes}
        appliedStatus={selectedStatus}
        appliedCraftType={selectedCraftType}
        appliedRecipients={selectedRecipients}
        appliedPieceTypeIds={selectedPieceTypeIds}
        appliedDifficulties={selectedDifficulties}
        appliedSortMode={sortMode}
        onApply={onApplyFilters}
      />
    </div>
  )
}

export default FilterBar
