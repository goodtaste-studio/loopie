import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MATERIAL_TYPE_META, MATERIAL_TYPES } from '../data/materials'
import {
  fetchMaterials,
  createMaterial,
  updateMaterial as updateMaterialRow,
  deleteMaterial as deleteMaterialRow,
  setMaterialAcquired,
} from '../lib/api/materials'
import Chip from '../components/Chip'
import CurrencyInput from '../components/CurrencyInput'
import LoadError from '../components/LoadError'
import Stepper from '../components/Stepper'
import Toast from '../components/Toast'

// Mismo margen de gracia que Diario (ver DiaryPage.jsx) — el borrado real
// en Supabase se retrasa este tiempo exacto para caber en la ventana del
// toast (Toast.jsx).
const DELETE_GRACE_MS = 4000

const inputClass =
  'h-[54px] w-full rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-4 font-ui text-[15px] text-ink placeholder:text-ink/40 focus:border-ink focus:outline-none focus:shadow-[0_0_0_3px_rgba(58,52,46,0.12)]'

function formatEuro(value) {
  if (value == null) return '—'
  return `${value.toFixed(2).replace('.', ',')} €`
}

function BackIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
      <polyline points="15 5 8 12 15 19" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  )
}

function BoxIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#B0A99C" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8">
      <path d="M21 8 12 3 3 8l9 5 9-5Z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </svg>
  )
}

// Pantalla completa de material (handoff `design_handoff_crear_diario_materiales`)
// — "Nuevo material" (sin `material`) o "Editar material" (con
// `material`). El tipo decide qué campos aplican (ver MATERIAL_TYPE_META);
// cambiar de tipo limpia los campos que ya no correspondan.
function MaterialEditor({ material, onSave, onClose }) {
  const isEditMode = !!material
  const [type, setType] = useState(material?.type ?? 'hilo')
  const [name, setName] = useState(material?.name ?? '')
  const [brand, setBrand] = useState(material?.brand ?? '')
  const [color, setColor] = useState(material?.color ?? '')
  const [colorReference, setColorReference] = useState(material?.colorReference ?? '')
  const [gramsPerSkein, setGramsPerSkein] = useState(material?.gramsPerSkein ?? null)
  const [quantity, setQuantity] = useState(material?.quantity ?? 0)
  const [price, setPrice] = useState(material?.price ?? null)
  const [acquired, setAcquired] = useState(material?.acquired ?? false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false)

  const initial = useRef({ type, name, brand, color, colorReference, gramsPerSkein, quantity, price, acquired })

  const fields = MATERIAL_TYPE_META[type]?.fields ?? []

  const updateType = (nextType) => {
    const nextFields = MATERIAL_TYPE_META[nextType]?.fields ?? []
    setType(nextType)
    if (!nextFields.includes('brand')) setBrand('')
    if (!nextFields.includes('color')) setColor('')
    if (!nextFields.includes('colorReference')) setColorReference('')
    if (!nextFields.includes('gramsPerSkein')) setGramsPerSkein(null)
    if (!nextFields.includes('quantity')) setQuantity(0)
    if (!nextFields.includes('price')) setPrice(null)
  }

  const isDirty =
    type !== initial.current.type ||
    name !== initial.current.name ||
    brand !== initial.current.brand ||
    color !== initial.current.color ||
    colorReference !== initial.current.colorReference ||
    gramsPerSkein !== initial.current.gramsPerSkein ||
    quantity !== initial.current.quantity ||
    price !== initial.current.price ||
    acquired !== initial.current.acquired

  const handleCloseRequest = () => {
    if (isDirty) {
      setDiscardConfirmOpen(true)
    } else {
      onClose()
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!name.trim() || isSaving) return
    setIsSaving(true)
    setSaveError(null)
    try {
      await onSave({ type, name: name.trim(), brand, color, colorReference, gramsPerSkein, quantity, price, acquired })
    } catch (error) {
      console.error(error)
      setSaveError('No se pudo guardar el material. Intenta de nuevo.')
    } finally {
      setIsSaving(false)
    }
  }

  return createPortal(
    <div className="brand-v2 fixed inset-0 z-50 flex flex-col bg-bone">
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full lg:max-w-[800px]">
          <form id="material-form" onSubmit={handleSubmit} className="px-4 pb-8 pt-6 sm:px-6">
            <div className="mb-6 flex items-center gap-3">
              <button
                type="button"
                onClick={handleCloseRequest}
                aria-label="Cerrar sin guardar"
                className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
              >
                <CloseIcon />
              </button>
            </div>

            <h1 className="mb-6 font-journal text-[31px] font-semibold leading-[1.05] tracking-[-0.01em] text-ink">
              {isEditMode ? 'Editar material' : 'Nuevo material'}
            </h1>

            <div className="mb-5">
              <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">Tipo</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {MATERIAL_TYPES.map((t) => (
                  <Chip key={t} active={type === t} onClick={() => updateType(t)}>
                    {MATERIAL_TYPE_META[t].label}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="mb-5">
              <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">Nombre</p>
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ej. Lana merino"
                autoFocus
                className={inputClass}
              />
            </div>

            {(fields.includes('brand') || fields.includes('color')) && (
              <div className="mb-5 flex gap-2">
                {fields.includes('brand') && (
                  <div className="flex-1">
                    <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">Marca</p>
                    <input type="text" value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="Ej. Katia" className={inputClass} />
                  </div>
                )}
                {fields.includes('color') && (
                  <div className="flex-1">
                    <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">Color</p>
                    <input type="text" value={color} onChange={(event) => setColor(event.target.value)} placeholder="Ej. Teja" className={inputClass} />
                  </div>
                )}
              </div>
            )}

            {(fields.includes('colorReference') || fields.includes('gramsPerSkein')) && (
              <div className="mb-5 flex gap-2">
                {fields.includes('colorReference') && (
                  <div className="flex-1">
                    <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">Referencia de color</p>
                    <input
                      type="text"
                      value={colorReference}
                      onChange={(event) => setColorReference(event.target.value)}
                      placeholder="Ej. Drops Merino Extra Fine, color 05"
                      className={inputClass}
                    />
                  </div>
                )}
                {fields.includes('gramsPerSkein') && (
                  <div className="flex-1">
                    <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">Gramos por ovillo</p>
                    <div className="flex h-[54px] items-center rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-4 focus-within:border-ink focus-within:shadow-[0_0_0_3px_rgba(58,52,46,0.12)]">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={gramsPerSkein ?? ''}
                        onChange={(event) => {
                          const digits = event.target.value.replace(/[^0-9]/g, '')
                          setGramsPerSkein(digits === '' ? null : Number(digits))
                        }}
                        placeholder="50"
                        className="w-full min-w-0 bg-transparent font-ui text-[15px] text-ink placeholder:text-ink/40 focus:outline-none"
                      />
                      <span className="shrink-0 font-ui text-[15px] font-bold text-[#8A8278]">g</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {(fields.includes('quantity') || fields.includes('price')) && (
              <div className="mb-5 flex gap-2">
                {fields.includes('quantity') && (
                  <div className="flex-1">
                    <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">Cantidad</p>
                    <Stepper value={quantity} onChange={setQuantity} min={0} />
                  </div>
                )}
                {fields.includes('price') && (
                  <div className="flex-1">
                    <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">Precio</p>
                    <CurrencyInput value={price} onChange={setPrice} />
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setAcquired((prev) => !prev)}
              className="flex h-[54px] w-full items-center gap-3 rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-4"
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border-2 transition ${
                  acquired ? 'border-ink bg-ink text-lime' : 'border-ink/30 text-transparent'
                }`}
              >
                <CheckIcon />
              </span>
              <span className="font-ui text-[15px] font-medium text-ink">Ya lo tengo</span>
            </button>
          </form>
        </div>
      </div>

      <div className="shrink-0 border-t border-ink/10 bg-bone px-4 py-3 sm:px-6">
        <div className="mx-auto w-full lg:max-w-[800px]">
          {saveError && (
            <p role="alert" className="mb-2 text-center text-sm text-danger">{saveError}</p>
          )}
          <button
            type="submit"
            form="material-form"
            disabled={!name.trim() || isSaving}
            className="flex h-14 w-full items-center justify-center rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
          >
            {isSaving ? 'Guardando...' : 'Guardar material'}
          </button>
        </div>
      </div>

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

function MaterialsPage({ projects }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = projects.find((p) => p.id === id)

  const [materials, setMaterials] = useState([])
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState(null)
  const [toast, setToast] = useState(null)
  const [loadError, setLoadError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!id) return
    let isMounted = true
    setLoadError(false)
    fetchMaterials(id)
      .then((data) => {
        if (isMounted) setMaterials(data)
      })
      .catch((error) => {
        console.error(error)
        if (isMounted) setLoadError(true)
      })
    return () => {
      isMounted = false
    }
  }, [id, reloadKey])

  const openNew = () => {
    setEditingMaterial(null)
    setEditorOpen(true)
  }

  const openEdit = (material) => {
    setEditingMaterial(material)
    setEditorOpen(true)
  }

  const handleSaveMaterial = async (values) => {
    if (editingMaterial) {
      await updateMaterialRow(editingMaterial.id, values)
      setMaterials((prev) => prev.map((m) => (m.id === editingMaterial.id ? { ...m, ...values } : m)))
    } else {
      const created = await createMaterial(project.id, values)
      setMaterials((prev) => [...prev, created])
    }
    setEditorOpen(false)
  }

  const toggleAcquired = async (materialId) => {
    const material = materials.find((m) => m.id === materialId)
    if (!material) return
    const next = !material.acquired
    setMaterials((prev) => prev.map((m) => (m.id === materialId ? { ...m, acquired: next } : m)))
    try {
      await setMaterialAcquired(materialId, next)
    } catch (error) {
      console.error(error)
      setMaterials((prev) => prev.map((m) => (m.id === materialId ? { ...m, acquired: !next } : m)))
      setToast({ icon: 'warning', message: 'No se pudo guardar. Revisa tu conexión.' })
    }
  }

  // Directo + Deshacer (mismo Toast que Duplicar/Archivar y Diario) — ver
  // DELETE_GRACE_MS arriba.
  const deleteMaterial = (materialId) => {
    const material = materials.find((m) => m.id === materialId)
    if (!material) return
    setMaterials((prev) => prev.filter((m) => m.id !== materialId))

    const timer = setTimeout(() => {
      deleteMaterialRow(materialId).catch((error) => {
        console.error(error)
        setMaterials((prev) => [...prev, material])
        setToast({ icon: 'warning', message: `No se pudo eliminar "${material.name}"` })
      })
    }, DELETE_GRACE_MS)

    setToast({
      icon: 'trash',
      message: `"${material.name}" eliminado`,
      actions: [
        {
          label: 'Deshacer',
          tone: 'lime',
          onClick: () => {
            clearTimeout(timer)
            setMaterials((prev) => [...prev, material])
          },
        },
      ],
    })
  }

  if (!project) {
    return (
      <div className="brand-v2 flex min-h-screen flex-col items-center justify-center gap-3 bg-bone px-4 text-center">
        <p className="text-ink/60">No se encontró el proyecto.</p>
        <Link to="/" className="text-sm font-bold text-cobalt hover:underline">
          Volver a mis proyectos
        </Link>
      </div>
    )
  }

  const totalCount = materials.length
  const acquiredCount = materials.filter((m) => m.acquired).length
  const totalPrice = materials.reduce((sum, m) => sum + (m.price ?? 0), 0)

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="mx-auto w-full flex-1 lg:max-w-[800px]">
        <div className="px-4 pb-32 pt-6 sm:px-6">
          <div className="mb-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/proyectos/${id}`)}
              aria-label="Volver al proyecto"
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
            >
              <BackIcon />
            </button>
            <span className="min-w-0 truncate font-ui text-sm text-ink/50">{project.name}</span>
          </div>

          <h1 className="font-journal text-[31px] font-semibold leading-[1.05] tracking-[-0.01em] text-ink">
            Materiales
          </h1>
          <p className="mb-6 mt-1 font-ui text-sm text-ink/40">
            {totalCount} · {acquiredCount} {acquiredCount === 1 ? 'conseguido' : 'conseguidos'} ·{' '}
            <span className="font-bold text-ink">{formatEuro(totalPrice)}</span>
          </p>

          {loadError ? (
            <LoadError
              message="No hemos podido cargar los materiales"
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          ) : materials.length === 0 ? (
            <div className="flex flex-col items-center px-4 pt-10 text-center">
              <div className="mb-5 flex h-[78px] w-[78px] items-center justify-center rounded-[24px] bg-ink/[0.06]">
                <BoxIcon />
              </div>
              <h2 className="mb-2 font-journal text-[21px] font-semibold text-ink">Aún no hay materiales</h2>
              <p className="max-w-[280px] font-ui text-[13.5px] leading-[1.5] text-ink/50">
                Anota la lana, las agujas y lo demás. Marca lo que ya tengas y ve sumando el gasto.
              </p>
              <button
                type="button"
                onClick={openNew}
                className="mt-7 flex h-14 w-full max-w-[280px] items-center justify-center gap-2 rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98]"
              >
                <PlusIcon />
                Añadir primer material
              </button>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {materials.map((material) => {
                const fields = MATERIAL_TYPE_META[material.type]?.fields ?? []
                const nameLine =
                  fields.includes('color') && material.color
                    ? `${material.name} · ${material.color}`
                    : material.name
                const brandPart = fields.includes('brand') ? material.brand || '—' : null
                const qtyPart = fields.includes('quantity')
                  ? `${material.quantity ?? 0} ${MATERIAL_TYPE_META[material.type]?.unit ?? 'uds'}`
                  : null
                const pricePart = fields.includes('price') ? formatEuro(material.price) : null
                const metaLine = [brandPart, qtyPart, pricePart].filter(Boolean).join(' · ')

                return (
                  <li
                    key={material.id}
                    className={`flex items-start gap-3 rounded-[18px] bg-surface p-[17px] shadow-[0_3px_14px_rgba(58,52,46,0.07),0_1px_2px_rgba(58,52,46,0.04)] transition-opacity ${
                      material.acquired ? 'opacity-55' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleAcquired(material.id)}
                      aria-label="Marcar como conseguido"
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border-2 transition ${
                        material.acquired ? 'border-ink bg-ink text-lime' : 'border-ink/30 text-transparent'
                      }`}
                    >
                      <CheckIcon />
                    </button>

                    <div className="min-w-0 flex-1">
                      <span className="mb-1.5 inline-block rounded-md bg-ink/[0.06] px-[9px] py-[3px] font-ui text-[10px] font-bold uppercase tracking-wide text-ink/60">
                        {MATERIAL_TYPE_META[material.type]?.label ?? MATERIAL_TYPE_META.otro.label}
                      </span>
                      <p className={`font-journal text-[19px] leading-tight ${material.acquired ? 'text-[#A79E90] line-through' : 'text-ink'}`}>
                        {nameLine}
                      </p>
                      {metaLine && <p className="mt-1 font-ui text-[12.5px] text-ink/45">{metaLine}</p>}
                    </div>

                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(material)}
                        aria-label="Editar material"
                        className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink/40 transition hover:bg-ink/[0.06] hover:text-ink"
                      >
                        <PencilIcon />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMaterial(material.id)}
                        aria-label="Eliminar material"
                        className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink/40 transition hover:bg-danger/10 hover:text-danger"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                          <path d="M3 6h18" />
                          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          <path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        </svg>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {materials.length > 0 && (
        <div className="fixed inset-x-0 bottom-[26px] px-4 sm:px-6">
          <div className="mx-auto w-full lg:max-w-[800px]">
            <button
              type="button"
              onClick={openNew}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98]"
            >
              <PlusIcon />
              Añadir material
            </button>
          </div>
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {editorOpen && (
        <MaterialEditor
          material={editingMaterial}
          onSave={handleSaveMaterial}
          onClose={() => setEditorOpen(false)}
        />
      )}
    </div>
  )
}

export default MaterialsPage
