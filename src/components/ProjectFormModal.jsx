import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CRAFT_TYPE_META,
  CRAFT_TYPES,
  DIFFICULTY_META,
  DIFFICULTIES,
  RECIPIENT_META,
  RECIPIENTS,
  STATUS_META,
  STATUSES,
} from '../data/projects'
import { uploadCoverImage } from '../lib/api/storage'

const inputClass =
  'w-full rounded-full border border-ink/15 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none'

const EMPTY_FORM = {
  name: '',
  description: '',
  craftType: 'crochet',
  status: 'sin_empezar',
  recipient: 'para_mi',
  difficulty: 'relajado',
  progress: 0,
  cover: null,
}

function formFromProject(project) {
  return {
    name: project.name,
    description: project.description ?? '',
    craftType: project.craftType,
    status: project.status,
    recipient: project.recipient,
    difficulty: project.difficulty,
    progress: project.progress,
    cover: project.cover,
  }
}

function FormField({ label, children }) {
  return (
    <div className="mb-5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
        {label}
      </p>
      {children}
    </div>
  )
}

function PillGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = value === option.id
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              active
                ? 'bg-brand-red text-cream'
                : 'border border-ink/15 text-ink/70 hover:border-ink/30'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function ProjectFormModal({
  open,
  onClose,
  onSave,
  project,
  userId,
  pieceTypes,
  onAddPieceType,
  onRemovePieceType,
}) {
  const isEditMode = !!project
  const [form, setForm] = useState(EMPTY_FORM)
  const [coverFile, setCoverFile] = useState(null)
  const [pieceType, setPieceType] = useState(pieceTypes[0]?.id ?? '')
  const [newCategory, setNewCategory] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (open) {
      setForm(project ? formFromProject(project) : EMPTY_FORM)
      setPieceType(project?.pieceType ?? pieceTypes[0]?.id ?? '')
      setNewCategory('')
      setCoverFile(null)
      setSaveError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project])

  if (!open) return null

  const updateField = (field) => (value) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  const handleClose = () => {
    onClose()
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setCoverFile(file)
    updateField('cover')(URL.createObjectURL(file))
  }

  const handleAddCategory = async (event) => {
    event.preventDefault()
    const label = newCategory
    setNewCategory('')
    const id = await onAddPieceType(label)
    if (id) setPieceType(id)
  }

  const handleRemovePieceType = async (id) => {
    await onRemovePieceType(id)
    if (pieceType === id) {
      setPieceType(pieceTypes.find((pt) => pt.id !== id)?.id ?? '')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.name.trim() || isSaving) return

    setIsSaving(true)
    setSaveError(null)
    try {
      let coverUrl = form.cover
      if (coverFile) {
        coverUrl = await uploadCoverImage(coverFile, userId)
      }

      const sharedFields = {
        name: form.name.trim(),
        description: form.description.trim(),
        cover: coverUrl,
        craftType: form.craftType,
        status: form.status,
        progress: Number(form.progress),
        recipient: form.recipient,
        pieceType,
        difficulty: form.difficulty,
      }

      if (isEditMode) {
        const wasFinished = project.status === 'terminado'
        const isFinished = form.status === 'terminado'
        let finishedAt = project.finishedAt ?? null
        if (isFinished && !wasFinished) {
          finishedAt = new Date().toISOString().slice(0, 10)
        } else if (!isFinished && wasFinished) {
          finishedAt = null
        }
        await onSave({ ...sharedFields, finishedAt })
      } else {
        await onSave({
          ...sharedFields,
          finishedAt: form.status === 'terminado'
            ? new Date().toISOString().slice(0, 10)
            : null,
        })
      }
    } catch (error) {
      console.error(error)
      setSaveError('No se pudo guardar el proyecto. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-cream">
      <div className="mx-auto w-full lg:max-w-[800px]">
        <form onSubmit={handleSubmit} className="px-4 py-6 sm:px-6">
          <div className="mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={handleClose}
              aria-label="Cerrar sin guardar"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/60 text-ink transition hover:bg-white"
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
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>

            <h1 className="text-base font-semibold text-ink">
              {isEditMode ? 'Editar proyecto' : 'Nuevo proyecto'}
            </h1>

            <button
              type="submit"
              disabled={!form.name.trim() || isSaving}
              className="rounded-full bg-brand-red px-4 py-2 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-40"
            >
              {isSaving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>

          {saveError && (
            <p className="mb-4 text-center text-sm text-brand-red">
              {saveError}
            </p>
          )}

          <div className="mb-6">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="relative block h-[200px] w-full overflow-hidden rounded-2xl bg-placeholder"
            >
              {form.cover ? (
                <img
                  src={form.cover}
                  alt="Portada del proyecto"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ink/50">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-7 w-7"
                  >
                    <path d="M3 7h4l2-3h6l2 3h4v13H3V7Z" />
                    <circle cx="12" cy="13" r="4" />
                  </svg>
                  <span className="text-sm font-medium">
                    Subir desde galería o cámara
                  </span>
                </span>
              )}
            </button>
          </div>

          <FormField label="Nombre">
            <input
              type="text"
              value={form.name}
              onChange={(event) => updateField('name')(event.target.value)}
              placeholder="Ej. Bufanda infinita jaspeada"
              autoFocus
              className={inputClass}
            />
          </FormField>

          <FormField label="Descripción (opcional)">
            <textarea
              value={form.description}
              onChange={(event) =>
                updateField('description')(event.target.value)
              }
              rows={3}
              placeholder="Notas sobre el proyecto..."
              className="w-full rounded-2xl border border-ink/15 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none"
            />
          </FormField>

          <FormField label="Tipo">
            <PillGroup
              options={CRAFT_TYPES.map((id) => ({
                id,
                label: CRAFT_TYPE_META[id].label,
              }))}
              value={form.craftType}
              onChange={updateField('craftType')}
            />
          </FormField>

          <FormField label="Estado">
            <PillGroup
              options={STATUSES.map((id) => ({
                id,
                label: STATUS_META[id].label,
              }))}
              value={form.status}
              onChange={updateField('status')}
            />
          </FormField>

          <FormField label="Destinatario">
            <PillGroup
              options={RECIPIENTS.map((id) => ({
                id,
                label: RECIPIENT_META[id].label,
              }))}
              value={form.recipient}
              onChange={updateField('recipient')}
            />
          </FormField>

          <FormField label="Tipo de pieza">
            <div className="flex flex-wrap gap-2">
              {pieceTypes.map((pt) => {
                const active = pieceType === pt.id
                return (
                  <span
                    key={pt.id}
                    className={`inline-flex items-center rounded-full text-sm font-medium transition ${
                      active
                        ? 'bg-brand-red text-cream'
                        : 'border border-ink/15 text-ink/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setPieceType(pt.id)}
                      className="py-1.5 pl-3.5 pr-1.5"
                    >
                      {pt.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePieceType(pt.id)}
                      aria-label={`Eliminar categoría ${pt.label}`}
                      className="mr-2 rounded-full p-0.5 transition hover:bg-ink/10"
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
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={newCategory}
                onChange={(event) => setNewCategory(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    handleAddCategory(event)
                  }
                }}
                placeholder="Nueva categoría"
                className={inputClass}
              />
              <button
                type="button"
                onClick={handleAddCategory}
                disabled={!newCategory.trim()}
                className="shrink-0 rounded-full border border-ink/15 px-3.5 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30 disabled:opacity-40"
              >
                Añadir
              </button>
            </div>
          </FormField>

          <FormField label="Dificultad">
            <PillGroup
              options={DIFFICULTIES.map((id) => ({
                id,
                label: DIFFICULTY_META[id].label,
              }))}
              value={form.difficulty}
              onChange={updateField('difficulty')}
            />
          </FormField>

          <FormField label={`Progreso — ${form.progress}%`}>
            <input
              type="range"
              min="0"
              max="100"
              value={form.progress}
              onChange={(event) =>
                updateField('progress')(event.target.value)
              }
              className="w-full accent-brand-red"
            />
          </FormField>
        </form>
      </div>
    </div>,
    document.body,
  )
}

export default ProjectFormModal
