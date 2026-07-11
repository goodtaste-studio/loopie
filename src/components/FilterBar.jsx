import { useState } from 'react'
import { STATUS_META, STATUSES } from '../data/projects'
import FilterPanel from './FilterPanel'

function FilterBar({
  selectedStatus,
  onStatusChange,
  selectedRecipients,
  selectedPieceTypeIds,
  selectedDifficulties,
  pieceTypes,
  onAddPieceType,
  onRemovePieceType,
  onApplyFilters,
}) {
  const [panelOpen, setPanelOpen] = useState(false)
  const activeCount =
    selectedRecipients.length +
    selectedPieceTypeIds.length +
    selectedDifficulties.length

  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 flex-nowrap items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => onStatusChange('todos')}
          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
            selectedStatus === 'todos'
              ? 'bg-ink text-cream'
              : 'bg-white/60 text-ink/70 hover:bg-white'
          }`}
        >
          Todos
        </button>
        {STATUSES.map((status) => {
          const meta = STATUS_META[status]
          const active = selectedStatus === status
          return (
            <button
              key={status}
              type="button"
              onClick={() => onStatusChange(status)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                active ? meta.badge : 'bg-white/60 text-ink/70 hover:bg-white'
              }`}
            >
              {meta.label}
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
        className="relative ml-1 shrink-0 rounded-xl bg-ink p-2.5 text-cream shadow-sm transition hover:bg-ink/85 active:scale-95"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <path d="M4 5h16l-6 7.5V19l-4 2v-8.5L4 5Z" />
        </svg>
        {activeCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-brand-red text-[10px] font-semibold text-cream ring-2 ring-cream">
            {activeCount}
          </span>
        )}
      </button>

      <FilterPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        pieceTypes={pieceTypes}
        onAddPieceType={onAddPieceType}
        onRemovePieceType={onRemovePieceType}
        appliedRecipients={selectedRecipients}
        appliedPieceTypeIds={selectedPieceTypeIds}
        appliedDifficulties={selectedDifficulties}
        onApply={onApplyFilters}
      />
    </div>
  )
}

export default FilterBar
