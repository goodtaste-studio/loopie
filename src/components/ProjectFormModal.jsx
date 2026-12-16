import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CRAFT_TYPE_META,
  CRAFT_TYPES,
  DIFFICULTY_META,
  DIFFICULTIES,
  RECIPIENT_META,
  RECIPIENTS,
} from '../data/projects'
import { getCategoryColor, isPermanentCategory } from '../data/pieceTypes'
import { uploadCoverImage } from '../lib/api/storage'
import BottomSheet from './BottomSheet'
import CategoryColorPicker from './CategoryColorPicker'
import SegmentedControl from './SegmentedControl'

// Input "estándar" del handoff (54px, radio 14px, papel) — reemplaza el
// pill `rounded-full` que tenía este formulario antes de este rediseño.
const inputClass =
  'h-[54px] w-full rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-4 font-ui text-[15px] text-ink placeholder:text-ink/40 focus:border-ink focus:outline-none focus:shadow-[0_0_0_3px_rgba(58,52,46,0.12)]'

const EMPTY_FORM = {
  name: '',
  craftType: 'crochet',
  recipient: 'para_mi',
  difficulty: 'relajado',
  cover: null,
  unitLabel: 'fila',
  targetCount: '',
  patternName: '',
  designer: '',
}

function formFromProject(project) {
  return {
    name: project.name,
    craftType: project.craftType,
    recipient: project.recipient,
    difficulty: project.difficulty,
    cover: project.cover,
    unitLabel: project.unitLabel ?? 'fila',
    targetCount: project.targetCount != null ? String(project.targetCount) : '',
    patternName: project.patternName ?? '',
    designer: project.designer ?? '',
  }
}

function FormField({ label, children }) {
  return (
    <div className="mb-5">
      <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">
        {label}
      </p>
      {children}
    </div>
  )
}

function ImageIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="9" cy="9" r="1.75" />
      <path d="m21 15-5-5L5 21" />
    </svg>
  )
}

function ChevronDownIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0 text-ink/50">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function CheckIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="4 12.5 9.5 18 20 6" />
    </svg>
  )
}

function PencilIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function TrashIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  )
}

const FORM_ID = 'project-form'

function ProjectFormModal({
  open,
  onClose,
  onSave,
  project,
  userId,
  pieceTypes,
  onAddPieceType,
  onRemovePieceType,
  onUpdatePieceTypeColor,
  // Mueve todos los proyectos de una categoría a otra antes de borrarla —
  // ver requestRemovePieceType.
  onReassignPieceType,
  // Todos los proyectos de la cuenta (no solo el que se está editando) —
  // hace falta para saber, antes de borrar una categoría, a cuántos
  // proyectos afecta.
  projects = [],
  // Presente cuando se llega desde el Contador libre (P3 · estado 2): el
  // conteo acumulado sin proyecto se transfiere como cuenta inicial del
  // proyecto nuevo, que además nace "en marcha" en vez de "sin empezar".
  startFromCount = null,
}) {
  const isEditMode = !!project
  const [form, setForm] = useState(EMPTY_FORM)
  const [coverFile, setCoverFile] = useState(null)
  // Arranca vacío (no en `pieceTypes[0]?.id`) a propósito: tiene que
  // coincidir con el default de `initialRef` de abajo. Si no coinciden, el
  // primer `setPieceType` del efecto de apertura puede resultar un no-op
  // (mismo valor ya en pieceTypes[0]) — React no re-renderiza, `initialRef`
  // se queda sin sincronizar y `isDirty` da true en un formulario intacto.
  const [pieceType, setPieceType] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false)
  const fileInputRef = useRef(null)
  // Snapshot del form al abrir — punto de referencia para saber si hay
  // cambios sin guardar (ver `isDirty`), no dispara re-render por sí solo.
  const initialRef = useRef({ form: EMPTY_FORM, pieceType: '' })

  // Bottom sheet de categoría (handoff `design_handoff_crear_diario_materiales`)
  const [categorySheetOpen, setCategorySheetOpen] = useState(false)
  const [editingCategoryId, setEditingCategoryId] = useState(null)
  const [newCategoryName, setNewCategoryName] = useState('')

  const [removeConfirm, setRemoveConfirm] = useState(null)
  const [reassignTarget, setReassignTarget] = useState('')
  const [isReassigning, setIsReassigning] = useState(false)
  const [reassignError, setReassignError] = useState(null)

  useEffect(() => {
    if (open) {
      const initialForm = project ? formFromProject(project) : EMPTY_FORM
      const initialPieceType = project?.pieceType ?? pieceTypes[0]?.id ?? ''
      setForm(initialForm)
      setPieceType(initialPieceType)
      setCoverFile(null)
      setSaveError(null)
      setDiscardConfirmOpen(false)
      setCategorySheetOpen(false)
      setEditingCategoryId(null)
      setNewCategoryName('')
      initialRef.current = { form: initialForm, pieceType: initialPieceType }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, project])

  if (!open) return null

  const updateField = (field) => (value) =>
    setForm((prev) => ({ ...prev, [field]: value }))

  const isDirty =
    coverFile !== null ||
    pieceType !== initialRef.current.pieceType ||
    Object.keys(EMPTY_FORM).some((key) => form[key] !== initialRef.current.form[key])

  // Único punto de salida sin guardar (el botón X — este modal es a
  // pantalla completa, no hay backdrop ni botón Cancelar aparte). Con
  // cambios sin guardar, interrumpe con un confirm antes de perderlos.
  const handleCloseRequest = () => {
    if (isDirty) {
      setDiscardConfirmOpen(true)
    } else {
      onClose()
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setCoverFile(file)
    updateField('cover')(URL.createObjectURL(file))
  }

  const selectedPieceType = pieceTypes.find((pt) => pt.id === pieceType)
  const selectedCategoryColor = getCategoryColor(selectedPieceType)

  const selectCategory = (id) => {
    setPieceType(id)
    setCategorySheetOpen(false)
  }

  const handleAddCategory = async (event) => {
    event.preventDefault()
    const label = newCategoryName.trim()
    if (!label) return
    setNewCategoryName('')
    const id = await onAddPieceType(label)
    if (!id) return
    setPieceType(id)
    setCategorySheetOpen(false)
  }

  const handleRemovePieceType = async (id, fallbackId) => {
    await onRemovePieceType(id)
    if (pieceType === id) {
      setPieceType(fallbackId ?? pieceTypes.find((pt) => pt.id !== id)?.id ?? '')
    }
  }

  // Solo las categorías custom llegan aquí (las de fábrica no muestran
  // lápiz de edición, ver `!fixed` en el sheet). Si nadie la usa, se borra
  // directo — solo interrumpe con el aviso de reasignación cuando de
  // verdad hay proyectos que se quedarían sin categoría.
  const requestRemovePieceType = (id) => {
    const count = projects.filter((p) => p.pieceType === id).length
    if (count === 0) {
      handleRemovePieceType(id)
      return
    }
    const label = pieceTypes.find((pt) => pt.id === id)?.label ?? ''
    setReassignTarget('')
    setReassignError(null)
    setRemoveConfirm({ id, label, count })
  }

  // Reasigna primero, borra después — si la reasignación falla, la
  // categoría se queda tal cual (no se pierde a medias entre "movida" y
  // "sin borrar" ni entre "borrada" y "sin mover").
  const confirmReassignAndRemove = async () => {
    if (!removeConfirm || !reassignTarget || isReassigning) return
    setIsReassigning(true)
    setReassignError(null)
    try {
      await onReassignPieceType(removeConfirm.id, reassignTarget)
      await handleRemovePieceType(removeConfirm.id, reassignTarget)
      setEditingCategoryId(null)
      setRemoveConfirm(null)
    } catch (error) {
      console.error(error)
      setReassignError('No se pudieron mover los proyectos. Intenta de nuevo.')
    } finally {
      setIsReassigning(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!form.name.trim() || !pieceType || isSaving) return

    setIsSaving(true)
    setSaveError(null)
    try {
      let coverUrl = form.cover
      if (coverFile) {
        coverUrl = await uploadCoverImage(coverFile, userId)
      }

      await onSave({
        name: form.name.trim(),
        cover: coverUrl,
        craftType: form.craftType,
        recipient: form.recipient,
        pieceType,
        difficulty: form.difficulty,
        unitLabel: form.unitLabel.trim() || 'fila',
        targetCount: form.targetCount === '' ? null : Number(form.targetCount),
        patternName: form.patternName.trim(),
        designer: form.designer.trim(),
        ...(startFromCount != null
          ? { status: 'en_progreso', currentCount: startFromCount }
          : {}),
      })
    } catch (error) {
      console.error(error)
      setSaveError('No se pudo guardar el proyecto. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  return createPortal(
    <div className="brand-v2 fixed inset-0 z-50 flex flex-col bg-bone">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full lg:max-w-[800px]">
          <form id={FORM_ID} onSubmit={handleSubmit} className="px-4 pb-8 pt-6 sm:px-6">
            <div className="mb-6 flex items-center gap-3">
              <button
                type="button"
                onClick={handleCloseRequest}
                aria-label="Cerrar sin guardar"
                className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <h1 className="mb-6 font-journal text-[31px] font-semibold leading-[1.05] tracking-[-0.01em] text-ink">
              {isEditMode ? 'Editar proyecto' : 'Nuevo proyecto'}
            </h1>

            {startFromCount != null && (
              <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-lime/[0.32] px-[13px] py-[7px] font-ui text-xs text-ink">
                <CheckIcon className="h-3.5 w-3.5 shrink-0" />
                Empieza en la fila {startFromCount} · tu conteo se conserva
              </div>
            )}

            <div className="mb-6">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative flex h-[120px] w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border-[1.5px] border-dashed border-ink/30 bg-transparent text-ink/60"
              >
                {form.cover ? (
                  <img src={form.cover} alt="Portada del proyecto" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <>
                    <ImageIcon className="h-5 w-5 shrink-0" />
                    <span className="font-ui text-sm font-medium">
                      Añadir foto de portada · <span className="text-ink/40">opcional</span>
                    </span>
                  </>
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

            <FormField label="Tipo">
              <SegmentedControl
                options={CRAFT_TYPES.map((id) => ({ id, label: CRAFT_TYPE_META[id].label }))}
                value={form.craftType}
                onChange={updateField('craftType')}
              />
            </FormField>

            <FormField label="Para quién">
              <SegmentedControl
                options={RECIPIENTS.map((id) => ({ id, label: RECIPIENT_META[id].label }))}
                value={form.recipient}
                onChange={updateField('recipient')}
              />
            </FormField>

            <FormField label="Categoría">
              {pieceTypes.length === 0 ? (
                <p className="rounded-[14px] bg-ink/5 px-4 py-3 font-ui text-sm text-ink/60">
                  No se han podido cargar las categorías. Intenta de nuevo.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setCategorySheetOpen(true)}
                  className="flex h-[54px] w-full items-center gap-3 rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-4"
                >
                  <span
                    className={`h-3 w-3 shrink-0 rounded-full ${
                      selectedCategoryColor ? selectedCategoryColor.bg : 'bg-ink/25'
                    }`}
                  />
                  <span className="flex-1 truncate text-left font-ui text-[15px] text-ink">
                    {selectedPieceType?.label ?? 'Elegir categoría'}
                  </span>
                  <ChevronDownIcon />
                </button>
              )}
            </FormField>

            <FormField label="Patrón · opcional">
              <div className="flex gap-2">
                <div className="flex-1">
                  <input
                    type="text"
                    value={form.patternName}
                    onChange={(event) => updateField('patternName')(event.target.value)}
                    placeholder="Ej. Sophie Scarf"
                    className={inputClass}
                  />
                  <p className="mt-1.5 font-ui text-[11px] text-ink/40">nombre</p>
                </div>
                <div className="flex-1">
                  <input
                    type="text"
                    value={form.designer}
                    onChange={(event) => updateField('designer')(event.target.value)}
                    placeholder="Ej. PetiteKnit"
                    className={inputClass}
                  />
                  <p className="mt-1.5 font-ui text-[11px] text-ink/40">diseñadora/marca</p>
                </div>
              </div>
            </FormField>

            <FormField label="Objetivo · opcional">
              <div className="flex gap-2">
                <div className="flex-[1.4]">
                  <input
                    type="text"
                    value={form.unitLabel}
                    onChange={(event) => updateField('unitLabel')(event.target.value)}
                    placeholder="filas"
                    className={inputClass}
                  />
                  <p className="mt-1.5 font-ui text-[11px] text-ink/40">unidad</p>
                </div>
                <div className="flex-1">
                  <input
                    type="number"
                    min="0"
                    value={form.targetCount}
                    onChange={(event) => updateField('targetCount')(event.target.value)}
                    placeholder="240"
                    className={inputClass}
                  />
                  <p className="mt-1.5 font-ui text-[11px] text-ink/40">total</p>
                </div>
              </div>
            </FormField>

            <FormField label="Ritmo">
              <SegmentedControl
                options={DIFFICULTIES.map((id) => ({ id, label: DIFFICULTY_META[id].label }))}
                value={form.difficulty}
                onChange={updateField('difficulty')}
              />
            </FormField>
          </form>
        </div>
      </div>

      <div className="shrink-0 border-t border-ink/10 bg-bone px-4 py-3 sm:px-6">
        <div className="mx-auto w-full lg:max-w-[800px]">
          {saveError && (
            <p className="mb-2 text-center text-sm text-danger">{saveError}</p>
          )}
          <button
            type="submit"
            form={FORM_ID}
            disabled={!form.name.trim() || !pieceType || isSaving}
            className="flex h-14 w-full items-center justify-center rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
          >
            {isSaving ? 'Guardando...' : isEditMode ? 'Guardar cambios' : 'Crear proyecto'}
          </button>
        </div>
      </div>

      <BottomSheet open={categorySheetOpen} onClose={() => setCategorySheetOpen(false)} title="Categoría">
        <div className="mb-1 flex flex-col gap-2.5">
          {pieceTypes.map((pt) => {
            const active = pieceType === pt.id
            const categoryColor = getCategoryColor(pt)
            const permanent = isPermanentCategory(pt.label)
            const editing = editingCategoryId === pt.id
            return (
              <div key={pt.id}>
                <div
                  className={`flex h-[52px] items-center gap-3 rounded-[14px] bg-surface px-4 ${
                    active ? 'border-[1.5px] border-ink' : 'border-[1.5px] border-transparent'
                  }`}
                >
                  <button type="button" onClick={() => selectCategory(pt.id)} className="flex flex-1 items-center gap-3 text-left">
                    <span className={`h-3 w-3 shrink-0 rounded-full ${categoryColor ? categoryColor.bg : 'bg-ink/25'}`} />
                    <span className="flex-1 truncate font-ui text-[15px] text-ink">{pt.label}</span>
                  </button>
                  {active && <CheckIcon className="h-[18px] w-[18px] shrink-0 text-ink" />}
                  <button
                    type="button"
                    onClick={() => setEditingCategoryId(editing ? null : pt.id)}
                    aria-label={`Editar color de ${pt.label}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-ink/[0.07]"
                  >
                    <PencilIcon className="h-5 w-5" />
                  </button>
                </div>

                {editing && (
                  <div className="mt-2 flex flex-col gap-2.5 rounded-[14px] border-[1.5px] border-ink/10 p-3">
                    <CategoryColorPicker
                      value={pt.color ?? null}
                      onChange={(color) => onUpdatePieceTypeColor(pt.id, color)}
                    />
                    {!permanent && (
                      <button
                        type="button"
                        onClick={() => requestRemovePieceType(pt.id)}
                        className="flex items-center justify-center gap-1.5 rounded-full border-[1.5px] border-danger/30 py-2 font-ui text-[13px] font-bold text-danger transition hover:bg-danger/5"
                      >
                        <TrashIcon className="h-4 w-4" />
                        Eliminar categoría
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="my-5 h-[1.5px] bg-ink/[0.12]" />

        <form onSubmit={handleAddCategory}>
          <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">
            Nueva categoría
          </p>
          <input
            type="text"
            value={newCategoryName}
            onChange={(event) => setNewCategoryName(event.target.value)}
            placeholder="Ej. Amigurumi"
            className={`${inputClass} mb-2`}
          />
          <p className="mb-4 font-ui text-[11.5px] text-[#7A736A]">
            Se crea sin color. Puedes dárselo más tarde en Ajustes → Categorías.
          </p>

          <button
            type="submit"
            disabled={!newCategoryName.trim()}
            className="flex h-14 w-full items-center justify-center rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
          >
            Añadir categoría
          </button>
        </form>
      </BottomSheet>

      {removeConfirm && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/40 p-4"
          onClick={() => !isReassigning && setRemoveConfirm(null)}
        >
          <div
            className="w-full max-w-[360px] rounded-2xl bg-bone p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="text-center font-journal text-lg font-semibold text-ink">
              Eliminar {removeConfirm.label}
            </p>
            <p className="mt-1.5 text-center font-ui text-sm text-ink/60">
              {removeConfirm.count} {removeConfirm.count === 1 ? 'proyecto usa' : 'proyectos usan'}{' '}
              esta categoría. Elige a dónde moverlos.
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {pieceTypes
                .filter((pt) => pt.id !== removeConfirm.id)
                .map((pt) => {
                  const active = reassignTarget === pt.id
                  const categoryColor = getCategoryColor(pt)
                  const activeClassName = categoryColor ? categoryColor.tag : 'bg-ink text-bone'
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setReassignTarget(pt.id)}
                      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-ui text-sm font-bold transition ${
                        active ? activeClassName : 'border border-ink/15 text-ink/70'
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          categoryColor ? categoryColor.bg : 'bg-ink/30'
                        }`}
                      />
                      {pt.label}
                    </button>
                  )
                })}
            </div>

            {reassignError && (
              <p className="mt-3 text-center font-ui text-xs text-danger-deep">{reassignError}</p>
            )}

            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={confirmReassignAndRemove}
                disabled={!reassignTarget || isReassigning}
                className="rounded-full bg-danger py-2.5 font-ui text-sm font-bold text-bone transition active:scale-[0.98] disabled:opacity-40"
              >
                {isReassigning ? 'Moviendo...' : 'Eliminar y mover'}
              </button>
              <button
                type="button"
                onClick={() => setRemoveConfirm(null)}
                disabled={isReassigning}
                className="py-2 font-ui text-sm font-medium text-ink/50 transition hover:text-ink/70 disabled:opacity-50"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {discardConfirmOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4"
          onClick={() => setDiscardConfirmOpen(false)}
        >
          <div
            className="w-full max-w-[320px] rounded-2xl bg-bone p-5 text-center shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <p className="font-journal text-lg font-semibold text-ink">¿Descartar cambios?</p>
            <p className="mt-1.5 font-ui text-sm text-ink/60">Se perderá lo que has escrito.</p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setDiscardConfirmOpen(false)
                  onClose()
                }}
                className="rounded-full bg-danger py-2.5 font-ui text-sm font-bold text-bone transition active:scale-[0.98]"
              >
                Descartar cambios
              </button>
              <button
                type="button"
                onClick={() => setDiscardConfirmOpen(false)}
                className="py-2 font-ui text-sm font-medium text-ink/50 transition hover:text-ink/70"
              >
                Seguir editando
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}

export default ProjectFormModal
