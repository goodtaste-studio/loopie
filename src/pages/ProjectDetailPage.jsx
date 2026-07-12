import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  DIFFICULTY_META,
  RECIPIENT_META,
  STATUS_META,
  STATUSES,
} from '../data/projects'
import { MATERIAL_TYPE_META, MATERIAL_TYPES } from '../data/materials'
import StatusBadge from '../components/StatusBadge'
import ShareCardModal from '../components/ShareCardModal'
import ProjectFormModal from '../components/ProjectFormModal'
import {
  fetchCounterSections,
  createCounterSection,
  updateCounterSection,
  deleteCounterSection,
} from '../lib/api/counterSections'
import {
  fetchDiaryEntries,
  createDiaryEntry,
  updateDiaryEntry as updateDiaryEntryRow,
  deleteDiaryEntry as deleteDiaryEntryRow,
} from '../lib/api/diaryEntries'
import {
  fetchMaterials,
  createMaterial,
  updateMaterial as updateMaterialRow,
  deleteMaterial as deleteMaterialRow,
} from '../lib/api/materials'

const TABS = [
  { id: 'contador', label: 'Contador' },
  { id: 'diario', label: 'Diario' },
  { id: 'materiales', label: 'Materiales' },
]

const inputClass =
  'w-full rounded-full border border-ink/15 bg-white px-3.5 py-1.5 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none'

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
  })
}

function Tag({ children }) {
  return (
    <span className="rounded-full border border-ink/15 bg-ink/10 px-3 py-1 text-xs font-medium text-ink/80">
      {children}
    </span>
  )
}

function EmptyState({ text }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/15 py-12 text-center text-sm text-ink/50">
      {text}
    </div>
  )
}

function PlusIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  )
}

function CounterCard({
  section,
  round,
  onIncrement,
  onDecrement,
  onResetRequest,
  numberClassName,
}) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-cream p-6 text-center">
      {section && <p className="text-sm text-ink/60">{section}</p>}
      <p className={`my-3 font-bold leading-none text-ink ${numberClassName}`}>
        {round}
      </p>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={onDecrement}
          aria-label="Restar vuelta"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-ink/15 text-2xl text-ink transition hover:bg-ink/5"
        >
          −
        </button>
        <button
          type="button"
          onClick={onResetRequest}
          aria-label="Reiniciar contador"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-ink/15 text-ink/60 transition hover:bg-ink/5"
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
            <path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" />
          </svg>
        </button>
        <button
          type="button"
          onClick={onIncrement}
          aria-label="Sumar vuelta"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-red text-2xl text-cream transition hover:bg-brand-red/90"
        >
          +
        </button>
      </div>
    </div>
  )
}

const MATERIAL_FIELD_META = {
  brand: { placeholder: 'Marca' },
  color: { placeholder: 'Color' },
  quantity: { placeholder: 'Cantidad' },
  price: { placeholder: 'Precio' },
}

function MaterialForm({ initialValues, onSubmit, onCancel }) {
  const [values, setValues] = useState({
    name: initialValues.name ?? '',
    type: initialValues.type ?? 'otro',
    brand: initialValues.brand ?? '',
    color: initialValues.color ?? '',
    quantity: initialValues.quantity ?? '',
    price: initialValues.price ?? '',
  })

  const updateField = (field) => (event) =>
    setValues((prev) => ({ ...prev, [field]: event.target.value }))

  const updateType = (type) => {
    const fields = MATERIAL_TYPE_META[type]?.fields ?? []
    setValues((prev) => {
      const next = { ...prev, type }
      for (const field of ['brand', 'color', 'quantity', 'price']) {
        if (!fields.includes(field)) next[field] = ''
      }
      return next
    })
  }

  const visibleFields = MATERIAL_TYPE_META[values.type]?.fields ?? []

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!values.name.trim()) return
    onSubmit({ ...values, name: values.name.trim() })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2 rounded-2xl border border-ink/10 bg-white/50 p-4"
    >
      <input
        type="text"
        value={values.name}
        onChange={updateField('name')}
        placeholder="Nombre"
        autoFocus
        className={inputClass}
      />

      <div className="flex flex-wrap gap-1.5">
        {MATERIAL_TYPES.map((type) => {
          const active = values.type === type
          return (
            <button
              key={type}
              type="button"
              onClick={() => updateType(type)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-brand-red text-cream'
                  : 'border border-ink/15 text-ink/60 hover:border-ink/30'
              }`}
            >
              {MATERIAL_TYPE_META[type].label}
            </button>
          )
        })}
      </div>

      {visibleFields.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {visibleFields.map((field) => (
            <input
              key={field}
              type="text"
              value={values[field]}
              onChange={updateField(field)}
              placeholder={MATERIAL_FIELD_META[field].placeholder}
              className={inputClass}
            />
          ))}
        </div>
      )}

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={!values.name.trim()}
          className="flex-1 rounded-full bg-brand-red py-2 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-40"
        >
          Guardar
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}

function ProjectDetailPage({
  projects,
  onUpdateProject,
  onDeleteProject,
  pieceTypes,
  onAddPieceType,
  onRemovePieceType,
  userId,
}) {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = projects.find((p) => p.id === id)

  const [activeTab, setActiveTab] = useState('contador')
  const [resetOpen, setResetOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)

  const [sections, setSections] = useState([])
  const [savingSection, setSavingSection] = useState(false)
  const [newSectionName, setNewSectionName] = useState('')
  const [editingSectionId, setEditingSectionId] = useState(null)
  const [editSectionDraft, setEditSectionDraft] = useState({
    name: '',
    rounds: '',
  })

  const [diaryEntries, setDiaryEntries] = useState([])
  const [addingDiary, setAddingDiary] = useState(false)
  const [newDiaryNote, setNewDiaryNote] = useState('')
  const [editingDiaryId, setEditingDiaryId] = useState(null)
  const [editDiaryNote, setEditDiaryNote] = useState('')

  const [materialsList, setMaterialsList] = useState([])
  const [checkedMaterials, setCheckedMaterials] = useState([])
  const [addingMaterial, setAddingMaterial] = useState(false)
  const [editingMaterialId, setEditingMaterialId] = useState(null)

  const [progress, setProgress] = useState(0)

  useEffect(() => {
    setProgress(project?.progress ?? 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    if (!id) return
    let isMounted = true

    Promise.all([
      fetchCounterSections(id),
      fetchDiaryEntries(id),
      fetchMaterials(id),
    ])
      .then(([sectionsData, diaryData, materialsData]) => {
        if (!isMounted) return
        setSections(sectionsData)
        setDiaryEntries(diaryData)
        setMaterialsList(materialsData)
      })
      .catch((error) => console.error(error))

    return () => {
      isMounted = false
    }
  }, [id])

  // "Días trabajados" = fechas únicas en las que hubo alguna actividad
  // real en el proyecto: una sección de contador creada/guardada, una
  // entrada de diario o un material añadido. Los taps de +1/-1 no cuentan
  // porque no generan una fila nueva (no tocan created_at).
  const daysWorked = useMemo(() => {
    const dates = new Set()
    sections.forEach((s) => {
      if (s.createdAt) dates.add(s.createdAt.slice(0, 10))
    })
    diaryEntries.forEach((e) => {
      if (e.date) dates.add(e.date)
    })
    materialsList.forEach((m) => {
      if (m.createdAt) dates.add(m.createdAt.slice(0, 10))
    })
    return dates.size
  }, [sections, diaryEntries, materialsList])

  if (!project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-cream px-4 text-center">
        <p className="text-ink/60">No se encontró el proyecto.</p>
        <Link
          to="/"
          className="text-sm font-medium text-brand-cobalt hover:underline"
        >
          Volver a mis proyectos
        </Link>
      </div>
    )
  }

  const pieceTypeLabel = pieceTypes.find(
    (pieceType) => pieceType.id === project.pieceType,
  )?.label
  const recipientLabel = RECIPIENT_META[project.recipient]?.label
  const difficultyLabel = DIFFICULTY_META[project.difficulty]?.label

  const activeSection = sections.length > 0 ? sections[sections.length - 1] : null
  const historySections = sections.slice(0, -1)

  const startCounter = async () => {
    const created = await createCounterSection(project.id, {
      name: 'Sección 1',
      rounds: 0,
    })
    setSections((prev) => [...prev, created])
  }

  const incrementRound = () => {
    if (!activeSection) return
    const newRounds = activeSection.rounds + 1
    setSections((prev) =>
      prev.map((s) => (s.id === activeSection.id ? { ...s, rounds: newRounds } : s)),
    )
    updateCounterSection(activeSection.id, { rounds: newRounds }).catch(console.error)
  }

  const decrementRound = () => {
    if (!activeSection) return
    const newRounds = Math.max(0, activeSection.rounds - 1)
    setSections((prev) =>
      prev.map((s) => (s.id === activeSection.id ? { ...s, rounds: newRounds } : s)),
    )
    updateCounterSection(activeSection.id, { rounds: newRounds }).catch(console.error)
  }

  const handleSaveAndReset = async () => {
    setResetOpen(false)
    const created = await createCounterSection(project.id, {
      name: 'Nueva sección',
      rounds: 0,
    })
    setSections((prev) => [...prev, created])
  }

  const handleResetWithoutSaving = async () => {
    if (!activeSection) {
      setResetOpen(false)
      return
    }
    setSections((prev) =>
      prev.map((s) => (s.id === activeSection.id ? { ...s, rounds: 0 } : s)),
    )
    setResetOpen(false)
    await updateCounterSection(activeSection.id, { rounds: 0 })
  }

  const openSaveSection = () => {
    setNewSectionName(activeSection?.name ?? '')
    setSavingSection(true)
  }

  const handleSaveSection = async (event) => {
    event.preventDefault()
    const trimmed = newSectionName.trim()
    if (!trimmed || !activeSection) return
    setSavingSection(false)
    setNewSectionName('')
    setSections((prev) =>
      prev.map((s) => (s.id === activeSection.id ? { ...s, name: trimmed } : s)),
    )
    await updateCounterSection(activeSection.id, { name: trimmed })
    const created = await createCounterSection(project.id, {
      name: 'Nueva sección',
      rounds: 0,
    })
    setSections((prev) => [...prev, created])
  }

  const startEditingSection = (section) => {
    setEditingSectionId(section.id)
    setEditSectionDraft({ name: section.name, rounds: String(section.rounds) })
  }

  const saveSectionEdit = async (event, sectionId) => {
    event.preventDefault()
    const trimmedName = editSectionDraft.name.trim()
    if (!trimmedName) return
    const roundsValue = Math.max(0, Number(editSectionDraft.rounds) || 0)
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId
          ? { ...s, name: trimmedName, rounds: roundsValue }
          : s,
      ),
    )
    setEditingSectionId(null)
    await updateCounterSection(sectionId, { name: trimmedName, rounds: roundsValue })
  }

  const deleteSection = async (sectionId) => {
    setSections((prev) => prev.filter((s) => s.id !== sectionId))
    setEditingSectionId(null)
    await deleteCounterSection(sectionId)
  }

  const todayISO = new Date().toISOString().slice(0, 10)

  const handleAddDiaryEntry = async (event) => {
    event.preventDefault()
    const trimmed = newDiaryNote.trim()
    if (!trimmed) return
    setNewDiaryNote('')
    setAddingDiary(false)
    const created = await createDiaryEntry(project.id, trimmed)
    setDiaryEntries((prev) => [...prev, created])
  }

  const startEditingDiary = (entry) => {
    setEditingDiaryId(entry.id)
    setEditDiaryNote(entry.note)
  }

  const saveDiaryEdit = async (event, entryId) => {
    event.preventDefault()
    const trimmed = editDiaryNote.trim()
    if (!trimmed) return
    setDiaryEntries((prev) =>
      prev.map((entry) =>
        entry.id === entryId ? { ...entry, note: trimmed } : entry,
      ),
    )
    setEditingDiaryId(null)
    await updateDiaryEntryRow(entryId, trimmed)
  }

  const deleteDiaryEntry = async (entryId) => {
    setDiaryEntries((prev) => prev.filter((entry) => entry.id !== entryId))
    setEditingDiaryId(null)
    await deleteDiaryEntryRow(entryId)
  }

  const toggleMaterial = (materialId) => {
    setCheckedMaterials((prev) =>
      prev.includes(materialId)
        ? prev.filter((m) => m !== materialId)
        : [...prev, materialId],
    )
  }

  const addMaterial = async (values) => {
    setAddingMaterial(false)
    const created = await createMaterial(project.id, values)
    setMaterialsList((prev) => [...prev, created])
  }

  const saveMaterialEdit = async (materialId, values) => {
    setMaterialsList((prev) =>
      prev.map((m) => (m.id === materialId ? { ...m, ...values } : m)),
    )
    setEditingMaterialId(null)
    await updateMaterialRow(materialId, values)
  }

  const deleteMaterial = async (materialId) => {
    setMaterialsList((prev) => prev.filter((m) => m.id !== materialId))
    setEditingMaterialId(null)
    await deleteMaterialRow(materialId)
  }

  const handleStatusChange = (status) => {
    if (status === project.status) return
    const wasFinished = project.status === 'terminado'
    const isFinished = status === 'terminado'
    let finishedAt = project.finishedAt ?? null
    if (isFinished && !wasFinished) {
      finishedAt = new Date().toISOString().slice(0, 10)
    } else if (!isFinished && wasFinished) {
      finishedAt = null
    }
    onUpdateProject(project.id, { status, finishedAt }).catch(console.error)
  }

  const commitProgress = () => {
    if (progress === project.progress) return
    onUpdateProject(project.id, { progress }).catch(console.error)
  }

  const handleDeleteProject = async () => {
    setDeleting(true)
    try {
      await onDeleteProject(project.id)
      navigate('/')
    } catch (error) {
      console.error(error)
      setDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="mx-auto w-full lg:max-w-[800px]">
        <div className="px-4 py-6 sm:px-6">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Volver"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/60 text-ink transition hover:bg-white"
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
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                aria-label="Editar proyecto"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/60 text-ink transition hover:bg-white"
              >
                <PencilIcon />
              </button>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                aria-label="Compartir proyecto"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/60 text-ink transition hover:bg-white"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                  <polyline points="16 6 12 2 8 6" />
                  <line x1="12" y1="2" x2="12" y2="15" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                aria-label="Eliminar proyecto"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/60 text-ink transition hover:bg-white hover:text-brand-red"
              >
                <TrashIcon />
              </button>
            </div>
          </div>

          <div
            role={project.cover ? 'button' : undefined}
            tabIndex={project.cover ? 0 : undefined}
            onClick={project.cover ? () => setPhotoOpen(true) : undefined}
            onKeyDown={
              project.cover
                ? (event) => {
                    if (event.key === 'Enter') setPhotoOpen(true)
                  }
                : undefined
            }
            aria-label={project.cover ? 'Ver foto en pantalla completa' : undefined}
            className={`relative mb-4 h-[120px] w-full overflow-hidden rounded-2xl bg-placeholder ${
              project.cover ? 'cursor-pointer' : ''
            }`}
          >
            {project.cover && (
              <img
                src={project.cover}
                alt={project.name}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-3 pt-10">
              <h1 className="font-display text-lg leading-tight text-white">
                {project.name}
              </h1>
              <span className="shrink-0 rounded-full bg-cream/95 p-0.5">
                <StatusBadge status={project.status} />
              </span>
            </div>
          </div>

          <div className="mb-6 flex flex-wrap gap-1.5">
            {pieceTypeLabel && <Tag>{pieceTypeLabel}</Tag>}
            {recipientLabel && <Tag>{recipientLabel}</Tag>}
            {difficultyLabel && <Tag>{difficultyLabel}</Tag>}
          </div>

          <div className="mb-6">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
              Estado
            </p>
            <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {STATUSES.map((status) => {
                const meta = STATUS_META[status]
                const active = project.status === status
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleStatusChange(status)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                      active
                        ? meta.badge
                        : 'border border-ink/15 text-ink/70 hover:border-ink/30'
                    }`}
                  >
                    {meta.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mb-6">
            <p className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-ink/50">
              <span>Progreso</span>
              <span className="text-ink">{progress}%</span>
            </p>
            <input
              type="range"
              min="0"
              max="100"
              value={progress}
              onChange={(event) => setProgress(Number(event.target.value))}
              onMouseUp={commitProgress}
              onTouchEnd={commitProgress}
              className="w-full accent-brand-red"
            />
          </div>

          {activeSection ? (
            <div className="mb-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
                Contador activo
              </p>
              <CounterCard
                section={activeSection.name}
                round={activeSection.rounds}
                onIncrement={incrementRound}
                onDecrement={decrementRound}
                onResetRequest={() => setResetOpen(true)}
                numberClassName="text-6xl"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={startCounter}
              className="mb-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 py-6 text-sm font-medium text-ink/60 transition hover:border-ink/35 hover:text-ink"
            >
              <PlusIcon />
              Iniciar contador
            </button>
          )}

          <div className="mb-4 flex gap-1 border-b border-ink/10">
            {TABS.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-3 py-2.5 text-sm font-medium transition ${
                    active ? 'text-ink' : 'text-ink/40 hover:text-ink/60'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-brand-red" />
                  )}
                </button>
              )
            })}
          </div>

          {activeTab === 'contador' && (
            <div>
              {activeSection && (
                <>
                  <button
                    type="button"
                    onClick={openSaveSection}
                    className="mb-3 flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 py-2.5 text-sm font-medium text-ink transition hover:border-ink/30"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                    >
                      <path d="M5 3h14a1 1 0 0 1 1 1v17l-8-4-8 4V4a1 1 0 0 1 1-1Z" />
                    </svg>
                    Guardar sección actual
                  </button>

                  {savingSection && (
                    <form
                      onSubmit={handleSaveSection}
                      className="mb-4 flex gap-2 rounded-2xl border border-ink/10 bg-white/50 p-3"
                    >
                      <input
                        type="text"
                        value={newSectionName}
                        onChange={(event) =>
                          setNewSectionName(event.target.value)
                        }
                        placeholder="Nombre de la sección"
                        autoFocus
                        className={inputClass}
                      />
                      <button
                        type="submit"
                        disabled={!newSectionName.trim()}
                        className="shrink-0 rounded-full bg-brand-red px-4 py-1.5 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-40"
                      >
                        Guardar
                      </button>
                      <button
                        type="button"
                        onClick={() => setSavingSection(false)}
                        className="shrink-0 rounded-full border border-ink/15 px-3.5 py-1.5 text-sm font-medium text-ink/60 transition hover:border-ink/30"
                      >
                        Cancelar
                      </button>
                    </form>
                  )}
                </>
              )}

              {historySections.length > 0 ? (
                <ul className="space-y-2">
                  {historySections.map((section) =>
                    editingSectionId === section.id ? (
                      <li
                        key={section.id}
                        className="rounded-2xl border border-ink/10 bg-white/50 p-4"
                      >
                        <form
                          onSubmit={(event) => saveSectionEdit(event, section.id)}
                          className="space-y-2"
                        >
                          <input
                            type="text"
                            value={editSectionDraft.name}
                            onChange={(event) =>
                              setEditSectionDraft((prev) => ({
                                ...prev,
                                name: event.target.value,
                              }))
                            }
                            placeholder="Nombre de la sección"
                            autoFocus
                            className={inputClass}
                          />
                          <input
                            type="number"
                            min="0"
                            value={editSectionDraft.rounds}
                            onChange={(event) =>
                              setEditSectionDraft((prev) => ({
                                ...prev,
                                rounds: event.target.value,
                              }))
                            }
                            placeholder="Vueltas"
                            className={inputClass}
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="flex-1 rounded-full bg-brand-red py-2 text-sm font-medium text-cream transition hover:bg-brand-red/90"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingSectionId(null)}
                              className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSection(section.id)}
                              className="flex-1 rounded-full border border-brand-red/30 py-2 text-sm font-medium text-brand-red transition hover:bg-brand-red/5"
                            >
                              Eliminar
                            </button>
                          </div>
                        </form>
                      </li>
                    ) : (
                      <li key={section.id}>
                        <button
                          type="button"
                          onClick={() => startEditingSection(section)}
                          className="flex w-full items-center justify-between rounded-2xl border border-ink/10 bg-white/50 p-4 text-left transition hover:border-ink/20"
                        >
                          <span className="text-sm font-medium text-ink">
                            {section.name}
                          </span>
                          <span className="text-sm text-ink/50">
                            {section.rounds} vueltas
                          </span>
                        </button>
                      </li>
                    ),
                  )}
                </ul>
              ) : (
                <EmptyState text="Todavía no guardaste ninguna sección." />
              )}
            </div>
          )}

          {activeTab === 'diario' && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setNewDiaryNote('')
                  setAddingDiary(true)
                }}
                className="mb-3 flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 py-2.5 text-sm font-medium text-ink transition hover:border-ink/30"
              >
                <PlusIcon />
                Nueva entrada
              </button>

              {addingDiary && (
                <form
                  onSubmit={handleAddDiaryEntry}
                  className="mb-4 space-y-2 rounded-2xl border border-ink/10 bg-white/50 p-4"
                >
                  <p className="text-xs font-medium text-ink/50">
                    {formatDate(todayISO)}
                  </p>
                  <textarea
                    value={newDiaryNote}
                    onChange={(event) => setNewDiaryNote(event.target.value)}
                    placeholder="¿Qué avanzaste hoy?"
                    rows={3}
                    autoFocus
                    className="w-full rounded-2xl border border-ink/15 bg-white px-3.5 py-2 text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={!newDiaryNote.trim()}
                      className="flex-1 rounded-full bg-brand-red py-2 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-40"
                    >
                      Guardar
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddingDiary(false)}
                      className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              {diaryEntries.length > 0 ? (
                <ul className="space-y-3">
                  {diaryEntries.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-2xl border border-ink/10 bg-white/50 p-4"
                    >
                      {editingDiaryId === entry.id ? (
                        <form
                          onSubmit={(event) => saveDiaryEdit(event, entry.id)}
                          className="space-y-2"
                        >
                          <p className="text-xs font-medium text-ink/50">
                            {formatDate(entry.date)}
                          </p>
                          <textarea
                            value={editDiaryNote}
                            onChange={(event) =>
                              setEditDiaryNote(event.target.value)
                            }
                            rows={3}
                            autoFocus
                            className="w-full rounded-2xl border border-ink/15 bg-white px-3.5 py-2 text-sm text-ink focus:border-ink/30 focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="flex-1 rounded-full bg-brand-red py-2 text-sm font-medium text-cream transition hover:bg-brand-red/90"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingDiaryId(null)}
                              className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteDiaryEntry(entry.id)}
                              className="flex-1 rounded-full border border-brand-red/30 py-2 text-sm font-medium text-brand-red transition hover:bg-brand-red/5"
                            >
                              Eliminar
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-medium text-ink/50">
                              {formatDate(entry.date)}
                            </p>
                            <div className="flex shrink-0 gap-2">
                              <button
                                type="button"
                                onClick={() => startEditingDiary(entry)}
                                aria-label="Editar entrada"
                                className="text-ink/40 transition hover:text-ink"
                              >
                                <PencilIcon />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteDiaryEntry(entry.id)}
                                aria-label="Eliminar entrada"
                                className="text-ink/40 transition hover:text-brand-red"
                              >
                                <TrashIcon />
                              </button>
                            </div>
                          </div>
                          <p className="mt-1 text-sm text-ink">{entry.note}</p>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState text="Todavía no hay entradas en el diario." />
              )}
            </div>
          )}

          {activeTab === 'materiales' && (
            <div>
              <button
                type="button"
                onClick={() => setAddingMaterial(true)}
                className="mb-3 flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 py-2.5 text-sm font-medium text-ink transition hover:border-ink/30"
              >
                <PlusIcon />
                Nuevo material
              </button>

              {addingMaterial && (
                <div className="mb-4">
                  <MaterialForm
                    initialValues={{
                      name: '',
                      type: 'otro',
                      brand: '',
                      color: '',
                      quantity: '',
                      price: '',
                    }}
                    onSubmit={addMaterial}
                    onCancel={() => setAddingMaterial(false)}
                  />
                </div>
              )}

              {materialsList.length > 0 ? (
                <ul className="space-y-2">
                  {materialsList.map((material) => {
                    const checked = checkedMaterials.includes(material.id)
                    if (editingMaterialId === material.id) {
                      return (
                        <li key={material.id}>
                          <MaterialForm
                            initialValues={material}
                            onSubmit={(values) =>
                              saveMaterialEdit(material.id, values)
                            }
                            onCancel={() => setEditingMaterialId(null)}
                          />
                        </li>
                      )
                    }
                    const details = [material.brand, material.color]
                      .filter(Boolean)
                      .join(' · ')
                    const meta = [material.quantity, material.price]
                      .filter(Boolean)
                      .join(' · ')
                    return (
                      <li
                        key={material.id}
                        className="rounded-2xl border border-ink/10 bg-white/50 p-4"
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleMaterial(material.id)}
                            aria-label="Marcar como conseguido"
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              checked
                                ? 'border-brand-red bg-brand-red text-cream'
                                : 'border-ink/25'
                            }`}
                          >
                            {checked && (
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-3 w-3"
                              >
                                <path d="M20 6 9 17l-5-5" />
                              </svg>
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p
                                className={`text-sm font-medium ${
                                  checked
                                    ? 'text-ink/40 line-through'
                                    : 'text-ink'
                                }`}
                              >
                                {material.name}
                              </p>
                              <span className="shrink-0 rounded-full bg-ink/5 px-2 py-0.5 text-[10px] font-medium text-ink/50">
                                {MATERIAL_TYPE_META[material.type]?.label ??
                                  MATERIAL_TYPE_META.otro.label}
                              </span>
                            </div>
                            {details && (
                              <p className="mt-0.5 text-xs text-ink/50">
                                {details}
                              </p>
                            )}
                            {meta && (
                              <p className="mt-0.5 text-xs text-ink/50">
                                {meta}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMaterialId(material.id)}
                              aria-label="Editar material"
                              className="text-ink/40 transition hover:text-ink"
                            >
                              <PencilIcon />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMaterial(material.id)}
                              aria-label="Eliminar material"
                              className="text-ink/40 transition hover:text-brand-red"
                            >
                              <TrashIcon />
                            </button>
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <EmptyState text="Todavía no añadiste materiales." />
              )}
            </div>
          )}
        </div>
      </div>

      {resetOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
            onClick={() => setResetOpen(false)}
          >
            <div
              className="w-full max-w-[320px] rounded-2xl bg-cream p-5 text-center shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="text-base font-semibold text-ink">
                ¿Guardar esta sección antes de resetear?
              </p>
              <p className="mt-1 text-sm text-ink/60">
                {activeSection?.name ?? 'La sección actual'} tiene{' '}
                {activeSection?.rounds ?? 0} vueltas registradas.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleSaveAndReset}
                  className="rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90"
                >
                  Guardar y resetear
                </button>
                <button
                  type="button"
                  onClick={handleResetWithoutSaving}
                  className="rounded-full border border-ink/15 py-2.5 text-sm font-medium text-ink transition hover:border-ink/30"
                >
                  Resetear sin guardar
                </button>
                <button
                  type="button"
                  onClick={() => setResetOpen(false)}
                  className="py-2 text-sm font-medium text-ink/50 transition hover:text-ink/70"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {deleteOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
            onClick={() => !deleting && setDeleteOpen(false)}
          >
            <div
              className="w-full max-w-[320px] rounded-2xl bg-cream p-5 text-center shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <p className="text-base font-semibold text-ink">
                ¿Eliminar "{project.name}"?
              </p>
              <p className="mt-1 text-sm text-ink/60">
                Se borrarán también su contador, diario y materiales. Esta
                acción no se puede deshacer.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleDeleteProject}
                  disabled={deleting}
                  className="rounded-full bg-brand-red py-2.5 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-50"
                >
                  {deleting ? 'Eliminando...' : 'Eliminar proyecto'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(false)}
                  disabled={deleting}
                  className="py-2 text-sm font-medium text-ink/50 transition hover:text-ink/70 disabled:opacity-50"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {photoOpen &&
        project.cover &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
            onClick={() => setPhotoOpen(false)}
          >
            <button
              type="button"
              onClick={() => setPhotoOpen(false)}
              aria-label="Cerrar"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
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
            <img
              src={project.cover}
              alt={project.name}
              className="max-h-full max-w-full object-contain"
              onClick={(event) => event.stopPropagation()}
            />
          </div>,
          document.body,
        )}

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        project={project}
        sections={historySections}
        materials={materialsList}
        daysWorked={daysWorked}
      />

      <ProjectFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        project={project}
        userId={userId}
        onSave={async (updated) => {
          await onUpdateProject(project.id, updated)
          setEditOpen(false)
        }}
        pieceTypes={pieceTypes}
        onAddPieceType={onAddPieceType}
        onRemovePieceType={onRemovePieceType}
      />
    </div>
  )
}

export default ProjectDetailPage
