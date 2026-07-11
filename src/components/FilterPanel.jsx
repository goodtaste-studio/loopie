import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  DIFFICULTY_META,
  DIFFICULTIES,
  RECIPIENT_META,
  RECIPIENTS,
} from '../data/projects'

function FilterPanel({
  open,
  onClose,
  pieceTypes,
  onAddPieceType,
  onRemovePieceType,
  appliedRecipients,
  appliedPieceTypeIds,
  appliedDifficulties,
  onApply,
}) {
  const [pendingRecipients, setPendingRecipients] = useState(appliedRecipients)
  const [pendingPieceTypeIds, setPendingPieceTypeIds] =
    useState(appliedPieceTypeIds)
  const [pendingDifficulties, setPendingDifficulties] =
    useState(appliedDifficulties)
  const [newCategory, setNewCategory] = useState('')

  useEffect(() => {
    if (open) {
      setPendingRecipients(appliedRecipients)
      setPendingPieceTypeIds(appliedPieceTypeIds)
      setPendingDifficulties(appliedDifficulties)
      setNewCategory('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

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

  const handleRemovePieceType = async (id) => {
    setPendingPieceTypeIds((prev) => prev.filter((p) => p !== id))
    await onRemovePieceType(id)
  }

  const handleAddCategory = async (event) => {
    event.preventDefault()
    const label = newCategory
    setNewCategory('')
    const id = await onAddPieceType(label)
    if (id) {
      setPendingPieceTypeIds((prev) =>
        prev.includes(id) ? prev : [...prev, id],
      )
    }
  }

  const handleClear = () => {
    setPendingRecipients([])
    setPendingPieceTypeIds([])
    setPendingDifficulties([])
  }

  const handleApply = () => {
    onApply(pendingRecipients, pendingPieceTypeIds, pendingDifficulties)
    onClose()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-[440px] overflow-y-auto rounded-t-3xl bg-cream p-5 shadow-xl sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">Filtros</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar filtros"
            className="rounded-full p-1.5 text-ink/50 transition hover:bg-ink/5 hover:text-ink"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-5 w-5"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <section className="mb-6">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
            Destinatario
          </h3>
          <div className="flex flex-wrap gap-2">
            {RECIPIENTS.map((recipient) => {
              const active = pendingRecipients.includes(recipient)
              return (
                <button
                  key={recipient}
                  type="button"
                  onClick={() => toggleRecipient(recipient)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-brand-cobalt text-cream'
                      : 'border border-ink/15 text-ink/70 hover:border-ink/30'
                  }`}
                >
                  {RECIPIENT_META[recipient].label}
                </button>
              )
            })}
          </div>
        </section>

        <section className="mb-6">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
            Tipo de pieza
          </h3>
          <div className="flex flex-wrap gap-2">
            {pieceTypes.map((pieceType) => {
              const active = pendingPieceTypeIds.includes(pieceType.id)
              return (
                <span
                  key={pieceType.id}
                  className={`inline-flex items-center rounded-full text-sm font-medium transition ${
                    active
                      ? 'bg-brand-cobalt text-cream'
                      : 'border border-ink/15 text-ink/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => togglePieceType(pieceType.id)}
                    className="py-1.5 pl-3.5 pr-1.5"
                  >
                    {pieceType.label}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemovePieceType(pieceType.id)}
                    aria-label={`Eliminar categoría ${pieceType.label}`}
                    className={`mr-2 rounded-full p-0.5 transition hover:bg-ink/10 ${
                      active ? 'hover:bg-cream/20' : ''
                    }`}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      className="h-3 w-3"
                    >
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              )
            })}
          </div>

          <form onSubmit={handleAddCategory} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder="Nueva categoría"
              className="flex-1 rounded-full border border-ink/15 bg-white/60 px-3.5 py-1.5 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newCategory.trim()}
              className="shrink-0 rounded-full border border-ink/15 px-3.5 py-1.5 text-sm font-medium text-ink/70 transition hover:border-ink/30 disabled:opacity-40"
            >
              Añadir
            </button>
          </form>
        </section>

        <section className="mb-6">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
            Dificultad
          </h3>
          <div className="flex flex-wrap gap-2">
            {DIFFICULTIES.map((difficulty) => {
              const active = pendingDifficulties.includes(difficulty)
              return (
                <button
                  key={difficulty}
                  type="button"
                  onClick={() => toggleDifficulty(difficulty)}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-brand-cobalt text-cream'
                      : 'border border-ink/15 text-ink/70 hover:border-ink/30'
                  }`}
                >
                  {DIFFICULTY_META[difficulty].label}
                </button>
              )
            })}
          </div>
        </section>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleClear}
            className="flex-1 rounded-full border border-ink/15 py-2.5 text-sm font-medium text-ink/70 transition hover:border-ink/30"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90"
          >
            Aplicar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default FilterPanel
