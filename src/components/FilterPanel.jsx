import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CRAFT_TYPE_META,
  CRAFT_TYPES,
  DIFFICULTY_META,
  DIFFICULTIES,
  RECIPIENT_META,
  RECIPIENTS,
  projectMatchesFilters,
} from '../data/projects'
import { getCategoryColor } from '../data/pieceTypes'
import { StatusIcon } from './StatusBadge'

// Superset de los chips rápidos de FilterBar (añade Terminados) — sigue sin
// incluir Abandonados, mismo criterio de "poco frecuente de filtrar" que ahí.
// "Archivados" sí se incluye aquí aunque no esté en FilterBar: es la única
// forma de volver a ver un proyecto archivado (projectMatchesFilters excluye
// "archivado" de "Todos" a propósito).
const ESTADO_FILTERS = [
  { status: 'todos', label: 'Todos', icon: 'grid' },
  { status: 'en_progreso', label: 'En marcha', icon: 'play' },
  { status: 'pausado', label: 'Pausados', icon: 'pause' },
  { status: 'sin_empezar', label: 'Sin empezar', icon: 'dashed-circle' },
  { status: 'terminado', label: 'Terminados', icon: 'check' },
  { status: 'archivado', label: 'Archivados', icon: 'archive' },
]

// Iconos de un solo uso (técnica/destinatario/dificultad) — no comparten
// vocabulario visual con StatusIcon, así que viven aquí en vez de ahí.
function CraftTypeIcon({ craftType, className }) {
  if (craftType === 'crochet') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <path d="M6 2v7.3a2.3 2.3 0 1 0 2.3 2.3" />
        <path d="M6 3.3c1.5 0 2.3.8 2.3 2" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <line x1="3.3" y1="13.3" x2="12" y2="3.3" />
      <line x1="4" y1="2.7" x2="12.7" y2="12.7" />
    </svg>
  )
}

function RecipientIcon({ recipient, className }) {
  if (recipient === 'para_mi') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8" cy="5.3" r="2.3" />
        <path d="M3.7 13.3a4.3 4.3 0 0 1 8.6 0" />
      </svg>
    )
  }
  if (recipient === 'regalo') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2.7" y="6" width="10.6" height="7.3" rx="1" />
        <path d="M2.7 8.7h10.6" />
        <path d="M8 6v7.3" />
        <path d="M8 6c-.7-1.8-2.2-1.8-2.2-.8S6.7 6 8 6zM8 6c.7-1.8 2.2-1.8 2.2-.8S9.3 6 8 6z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13.7 9 8 14.7 1.3 8V3a1 1 0 0 1 1-1H8Z" />
      <circle cx="5.3" cy="5.3" r="1.1" />
    </svg>
  )
}

function DifficultyIcon({ difficulty, className }) {
  if (difficulty === 'concentracion') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8" cy="8" r="2.1" />
        <circle cx="8" cy="8" r="5.7" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.7 9.3a5.3 5.3 0 0 1 10.6 0" />
      <path d="M8 9.3 10.3 7" />
    </svg>
  )
}

const PILL_BASE =
  'inline-flex h-10 shrink-0 items-center gap-[7px] whitespace-nowrap rounded-full px-[15px] font-ui text-[13px] font-bold transition'

function pillClassName(active) {
  return active
    ? `${PILL_BASE} border-[1.5px] border-ink bg-ink text-bone`
    : `${PILL_BASE} border-[1.5px] border-ink/[0.22] bg-transparent text-ink`
}

function FilterSection({ label, hint, children }) {
  return (
    <section>
      <div className="mb-[13px] flex items-baseline justify-between">
        <span className="font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#6F675D]">
          {label}
        </span>
        {hint && (
          <span className="font-ui text-[11px] font-medium text-[#9A938A]">
            {hint}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  )
}

function FilterPanel({
  open,
  onClose,
  projects,
  pieceTypes,
  appliedStatus,
  appliedCraftType,
  appliedRecipients,
  appliedPieceTypeIds,
  appliedDifficulties,
  appliedSortMode,
  onApply,
}) {
  const [pendingStatus, setPendingStatus] = useState(appliedStatus)
  const [pendingCraftType, setPendingCraftType] = useState(appliedCraftType)
  const [pendingRecipients, setPendingRecipients] = useState(appliedRecipients)
  const [pendingPieceTypeIds, setPendingPieceTypeIds] =
    useState(appliedPieceTypeIds)
  const [pendingDifficulties, setPendingDifficulties] =
    useState(appliedDifficulties)
  const [pendingSortMode, setPendingSortMode] = useState(appliedSortMode)

  useEffect(() => {
    if (open) {
      setPendingStatus(appliedStatus)
      setPendingCraftType(appliedCraftType)
      setPendingRecipients(appliedRecipients)
      setPendingPieceTypeIds(appliedPieceTypeIds)
      setPendingDifficulties(appliedDifficulties)
      setPendingSortMode(appliedSortMode)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Conteo en vivo de "Ver N proyectos" — usa el mismo predicado que
  // ProjectsPage aplica a la lista real, pero sobre la selección PENDIENTE
  // (antes de confirmar), para que el botón refleje lo que se va a ver.
  const matchingCount = useMemo(
    () =>
      projects.filter((project) =>
        projectMatchesFilters(project, {
          status: pendingStatus,
          craftType: pendingCraftType,
          recipients: pendingRecipients,
          pieceTypeIds: pendingPieceTypeIds,
          difficulties: pendingDifficulties,
        }),
      ).length,
    [
      projects,
      pendingStatus,
      pendingCraftType,
      pendingRecipients,
      pendingPieceTypeIds,
      pendingDifficulties,
    ],
  )

  if (!open) return null

  const toggleRecipient = (recipient) => {
    setPendingRecipients((prev) =>
      prev.includes(recipient)
        ? prev.filter((r) => r !== recipient)
        : [...prev, recipient],
    )
  }

  const toggleDifficulty = (difficulty) => {
    setPendingDifficulties((prev) =>
      prev.includes(difficulty)
        ? prev.filter((d) => d !== difficulty)
        : [...prev, difficulty],
    )
  }

  const togglePieceType = (id) => {
    setPendingPieceTypeIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    )
  }

  const handleClear = () => {
    setPendingStatus('todos')
    setPendingCraftType('todas')
    setPendingRecipients([])
    setPendingPieceTypeIds([])
    setPendingDifficulties([])
    setPendingSortMode('recientes')
  }

  const handleApply = () => {
    onApply({
      status: pendingStatus,
      craftType: pendingCraftType,
      recipients: pendingRecipients,
      pieceTypeIds: pendingPieceTypeIds,
      difficulties: pendingDifficulties,
      sortMode: pendingSortMode,
    })
    onClose()
  }

  return createPortal(
    <div
      className="brand-v2 fixed inset-0 z-50 flex items-end justify-center bg-[rgba(35,31,27,0.5)] sm:items-center"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88%] w-full max-w-[440px] flex-col rounded-t-[26px] bg-bone shadow-[0_-14px_44px_rgba(35,31,27,0.28)] sm:rounded-[26px] sm:shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 justify-center pb-0.5 pt-2.5">
          <span className="h-1 w-[38px] rounded-full bg-ink/[0.22]" />
        </div>

        <div className="flex shrink-0 items-center justify-between px-[22px] pb-4 pt-3">
          <span className="font-ui text-xl font-bold tracking-[-0.01em] text-ink">
            Filtros
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar filtros"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-ink/[0.08] text-ink transition hover:bg-ink/[0.14]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              className="h-[15px] w-[15px]"
            >
              <line x1="5" y1="5" x2="19" y2="19" />
              <line x1="19" y1="5" x2="5" y2="19" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-[26px] overflow-y-auto px-[22px] pb-1">
          <FilterSection label="Estado" hint="elige uno">
            {ESTADO_FILTERS.map(({ status, label, icon }) => {
              const active = pendingStatus === status
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setPendingStatus(status)}
                  className={pillClassName(active)}
                >
                  <StatusIcon icon={icon} className="h-[13px] w-[13px]" />
                  {label}
                </button>
              )
            })}
          </FilterSection>

          <FilterSection label="Técnica" hint="elige una · dato nuevo">
            <button
              type="button"
              onClick={() => setPendingCraftType('todas')}
              className={pillClassName(pendingCraftType === 'todas')}
            >
              Todas
            </button>
            {CRAFT_TYPES.map((craftType) => {
              const active = pendingCraftType === craftType
              return (
                <button
                  key={craftType}
                  type="button"
                  onClick={() => setPendingCraftType(craftType)}
                  className={pillClassName(active)}
                >
                  <CraftTypeIcon craftType={craftType} className="h-[13px] w-[13px]" />
                  {CRAFT_TYPE_META[craftType].label}
                </button>
              )
            })}
          </FilterSection>

          <FilterSection label="Categoría" hint="una o varias">
            {pieceTypes.map((pieceType) => {
              const active = pendingPieceTypeIds.includes(pieceType.id)
              const categoryColor = getCategoryColor(pieceType)
              const baseClass = categoryColor
                ? categoryColor.tag
                : 'bg-ink/10 text-ink'
              const ringClass = categoryColor ? categoryColor.ring : 'ring-ink/40'
              return (
                <button
                  key={pieceType.id}
                  type="button"
                  onClick={() => togglePieceType(pieceType.id)}
                  className={`inline-flex h-[38px] items-center rounded-full px-[15px] font-ui text-[12.5px] font-bold transition ${baseClass} ${
                    active ? `ring-2 ring-inset ${ringClass}` : ''
                  }`}
                >
                  {pieceType.label}
                </button>
              )
            })}
          </FilterSection>

          <FilterSection label="Destinatario" hint="una o varias · dato nuevo">
            {RECIPIENTS.map((recipient) => {
              const active = pendingRecipients.includes(recipient)
              return (
                <button
                  key={recipient}
                  type="button"
                  onClick={() => toggleRecipient(recipient)}
                  className={pillClassName(active)}
                >
                  <RecipientIcon recipient={recipient} className="h-[13px] w-[13px]" />
                  {RECIPIENT_META[recipient].label}
                </button>
              )
            })}
          </FilterSection>

          <FilterSection label="Dificultad" hint="una o varias">
            {DIFFICULTIES.map((difficulty) => {
              const active = pendingDifficulties.includes(difficulty)
              return (
                <button
                  key={difficulty}
                  type="button"
                  onClick={() => toggleDifficulty(difficulty)}
                  className={pillClassName(active)}
                >
                  <DifficultyIcon difficulty={difficulty} className="h-[13px] w-[13px]" />
                  {DIFFICULTY_META[difficulty].label}
                </button>
              )
            })}
          </FilterSection>

          <section>
            <span className="mb-[13px] block font-ui text-[11px] font-bold uppercase tracking-[0.14em] text-[#6F675D]">
              Orden
            </span>
            <div className="flex w-full gap-[3px] rounded-[13px] bg-ink/[0.07] p-1">
              <button
                type="button"
                onClick={() => setPendingSortMode('recientes')}
                className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] font-ui text-[13px] font-bold transition ${
                  pendingSortMode === 'recientes'
                    ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(58,52,46,0.12)]'
                    : 'text-ink/55'
                }`}
              >
                Recientes <span className="text-sm">↓</span>
              </button>
              <button
                type="button"
                onClick={() => setPendingSortMode('nombre')}
                className={`h-10 flex-1 rounded-[10px] font-ui text-[13px] font-bold transition ${
                  pendingSortMode === 'nombre'
                    ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(58,52,46,0.12)]'
                    : 'text-ink/55'
                }`}
              >
                Nombre A–Z
              </button>
            </div>
          </section>
        </div>

        <div className="mt-5 flex shrink-0 items-center gap-3 border-t border-ink/10 px-[22px] pb-[30px] pt-4">
          <button
            type="button"
            onClick={handleClear}
            className="font-ui text-sm font-bold text-[#6F675D]"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition hover:scale-[1.01] active:scale-95"
          >
            Ver {matchingCount} proyecto{matchingCount === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default FilterPanel
