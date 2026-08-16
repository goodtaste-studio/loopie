import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MATERIAL_TYPE_META, MATERIAL_TYPES } from '../data/materials'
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

// P2 (ProjectDetailPage) es un resumen, no la interfaz de diario/
// materiales — esta página aloja esa interfaz (extraída tal cual del P2
// anterior, sin rediseñar) para que las tarjetas de Diario/Materiales de
// P2 tengan un destino real. No forma parte del handoff "P2 Detalle de
// Proyecto" — existe para no perder funcionalidad que hoy sí existe
// mientras esas subpantallas no tengan su propio diseño. El contador vivía
// aquí también, pero se mudó a su propia pantalla dedicada (P3 · Contador,
// ver src/pages/CounterPage.jsx) con un modelo de cuenta continua distinto
// del de "sección independiente" que usaba esta página.
const TABS = [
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

function EmptyState({ text }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/15 py-12 text-center text-sm text-ink/50">
      {text}
    </div>
  )
}

function PlusIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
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

function TrashIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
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
    <form onSubmit={handleSubmit} className="space-y-2 rounded-2xl border border-ink/10 bg-bone p-4">
      <input type="text" value={values.name} onChange={updateField('name')} placeholder="Nombre" autoFocus className={inputClass} />
      <div className="flex flex-wrap gap-1.5">
        {MATERIAL_TYPES.map((type) => {
          const active = values.type === type
          return (
            <button key={type} type="button" onClick={() => updateType(type)} className={`rounded-full px-3 py-1 font-ui text-xs font-bold transition ${active ? 'bg-ink text-bone' : 'border border-ink/15 text-ink/60 hover:border-ink/30'}`}>
              {MATERIAL_TYPE_META[type].label}
            </button>
          )
        })}
      </div>
      {visibleFields.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {visibleFields.map((field) => (
            <input key={field} type="text" value={values[field]} onChange={updateField(field)} placeholder={MATERIAL_FIELD_META[field].placeholder} className={inputClass} />
          ))}
        </div>
      )}
      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={!values.name.trim()} className="flex-1 rounded-full bg-lime py-2 text-sm font-bold text-ink transition active:scale-[0.98] disabled:opacity-40">
          Guardar
        </button>
        <button type="button" onClick={onCancel} className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30">
          Cancelar
        </button>
      </div>
    </form>
  )
}

function ProjectWorkspacePage({ projects }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const project = projects.find((p) => p.id === id)

  const initialTab = TABS.some((t) => t.id === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'diario'
  const [activeTab, setActiveTab] = useState(initialTab)

  const [diaryEntries, setDiaryEntries] = useState([])
  const [addingDiary, setAddingDiary] = useState(false)
  const [newDiaryNote, setNewDiaryNote] = useState('')
  const [editingDiaryId, setEditingDiaryId] = useState(null)
  const [editDiaryNote, setEditDiaryNote] = useState('')

  const [materialsList, setMaterialsList] = useState([])
  const [checkedMaterials, setCheckedMaterials] = useState([])
  const [addingMaterial, setAddingMaterial] = useState(false)
  const [editingMaterialId, setEditingMaterialId] = useState(null)

  useEffect(() => {
    if (!id) return
    let isMounted = true
    Promise.all([fetchDiaryEntries(id), fetchMaterials(id)])
      .then(([diaryData, materialsData]) => {
        if (!isMounted) return
        setDiaryEntries(diaryData)
        setMaterialsList(materialsData)
      })
      .catch((error) => console.error(error))
    return () => {
      isMounted = false
    }
  }, [id])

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
    setDiaryEntries((prev) => prev.map((entry) => (entry.id === entryId ? { ...entry, note: trimmed } : entry)))
    setEditingDiaryId(null)
    await updateDiaryEntryRow(entryId, trimmed)
  }

  const deleteDiaryEntry = async (entryId) => {
    setDiaryEntries((prev) => prev.filter((entry) => entry.id !== entryId))
    setEditingDiaryId(null)
    await deleteDiaryEntryRow(entryId)
  }

  const toggleMaterial = (materialId) => {
    setCheckedMaterials((prev) => (prev.includes(materialId) ? prev.filter((m) => m !== materialId) : [...prev, materialId]))
  }

  const addMaterial = async (values) => {
    setAddingMaterial(false)
    const created = await createMaterial(project.id, values)
    setMaterialsList((prev) => [...prev, created])
  }

  const saveMaterialEdit = async (materialId, values) => {
    setMaterialsList((prev) => prev.map((m) => (m.id === materialId ? { ...m, ...values } : m)))
    setEditingMaterialId(null)
    await updateMaterialRow(materialId, values)
  }

  const deleteMaterial = async (materialId) => {
    setMaterialsList((prev) => prev.filter((m) => m.id !== materialId))
    setEditingMaterialId(null)
    await deleteMaterialRow(materialId)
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

  return (
    <div className="brand-v2 min-h-screen bg-bone">
      <div className="mx-auto w-full lg:max-w-[800px]">
        <div className="px-4 py-6 sm:px-6">
          <div className="mb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/proyectos/${id}`)}
              aria-label="Volver al proyecto"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink/5 text-ink transition hover:bg-ink/10"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="min-w-0 truncate font-journal text-lg font-semibold text-ink">{project.name}</h1>
          </div>

          <div className="mb-4 flex gap-1 border-b border-ink/10">
            {TABS.map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-3 py-2.5 font-ui text-sm font-bold transition ${active ? 'text-ink' : 'text-ink/40 hover:text-ink/60'}`}
                >
                  {tab.label}
                  {active && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-ink" />}
                </button>
              )
            })}
          </div>

          {activeTab === 'diario' && (
            <div>
              <button type="button" onClick={() => { setNewDiaryNote(''); setAddingDiary(true) }} className="mb-3 flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 py-2.5 text-sm font-medium text-ink transition hover:border-ink/30">
                <PlusIcon />
                Nueva entrada
              </button>

              {addingDiary && (
                <form onSubmit={handleAddDiaryEntry} className="mb-4 space-y-2 rounded-2xl border border-ink/10 bg-bone p-4">
                  <p className="font-ui text-xs font-bold text-ink/50">{formatDate(todayISO)}</p>
                  <textarea value={newDiaryNote} onChange={(event) => setNewDiaryNote(event.target.value)} placeholder="¿Qué avanzaste hoy?" rows={3} autoFocus className="w-full rounded-2xl border border-ink/15 bg-white px-3.5 py-2 font-journal text-sm text-ink placeholder:text-ink/40 focus:border-ink/30 focus:outline-none" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={!newDiaryNote.trim()} className="flex-1 rounded-full bg-lime py-2 text-sm font-bold text-ink transition active:scale-[0.98] disabled:opacity-40">Guardar</button>
                    <button type="button" onClick={() => setAddingDiary(false)} className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30">Cancelar</button>
                  </div>
                </form>
              )}

              {diaryEntries.length > 0 ? (
                <ul className="space-y-3">
                  {diaryEntries.map((entry) => (
                    <li key={entry.id} className="rounded-2xl border border-ink/10 bg-bone p-4">
                      {editingDiaryId === entry.id ? (
                        <form onSubmit={(event) => saveDiaryEdit(event, entry.id)} className="space-y-2">
                          <p className="font-ui text-xs font-bold text-ink/50">{formatDate(entry.date)}</p>
                          <textarea value={editDiaryNote} onChange={(event) => setEditDiaryNote(event.target.value)} rows={3} autoFocus className="w-full rounded-2xl border border-ink/15 bg-white px-3.5 py-2 font-journal text-sm text-ink focus:border-ink/30 focus:outline-none" />
                          <div className="flex gap-2">
                            <button type="submit" className="flex-1 rounded-full bg-lime py-2 text-sm font-bold text-ink transition active:scale-[0.98]">Guardar</button>
                            <button type="button" onClick={() => setEditingDiaryId(null)} className="flex-1 rounded-full border border-ink/15 py-2 text-sm font-medium text-ink/70 transition hover:border-ink/30">Cancelar</button>
                            <button type="button" onClick={() => deleteDiaryEntry(entry.id)} className="flex-1 rounded-full border border-danger/30 py-2 text-sm font-medium text-danger transition hover:bg-danger/5">Eliminar</button>
                          </div>
                        </form>
                      ) : (
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-ui text-xs font-bold text-ink/50">{formatDate(entry.date)}</p>
                            <div className="flex shrink-0 gap-2">
                              <button type="button" onClick={() => startEditingDiary(entry)} aria-label="Editar entrada" className="text-ink/40 transition hover:text-ink">
                                <PencilIcon />
                              </button>
                              <button type="button" onClick={() => deleteDiaryEntry(entry.id)} aria-label="Eliminar entrada" className="text-ink/40 transition hover:text-danger">
                                <TrashIcon />
                              </button>
                            </div>
                          </div>
                          <p className="mt-1 font-journal text-sm text-ink">{entry.note}</p>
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
              <button type="button" onClick={() => setAddingMaterial(true)} className="mb-3 flex w-full items-center justify-center gap-2 rounded-full border border-ink/15 py-2.5 text-sm font-medium text-ink transition hover:border-ink/30">
                <PlusIcon />
                Nuevo material
              </button>

              {addingMaterial && (
                <div className="mb-4">
                  <MaterialForm initialValues={{ name: '', type: 'otro', brand: '', color: '', quantity: '', price: '' }} onSubmit={addMaterial} onCancel={() => setAddingMaterial(false)} />
                </div>
              )}

              {materialsList.length > 0 ? (
                <ul className="space-y-2">
                  {materialsList.map((material) => {
                    const checked = checkedMaterials.includes(material.id)
                    if (editingMaterialId === material.id) {
                      return (
                        <li key={material.id}>
                          <MaterialForm initialValues={material} onSubmit={(values) => saveMaterialEdit(material.id, values)} onCancel={() => setEditingMaterialId(null)} />
                        </li>
                      )
                    }
                    const details = [material.brand, material.color].filter(Boolean).join(' · ')
                    const meta = [material.quantity, material.price].filter(Boolean).join(' · ')
                    return (
                      <li key={material.id} className="rounded-2xl border border-ink/10 bg-bone p-4">
                        <div className="flex items-start gap-3">
                          <button type="button" onClick={() => toggleMaterial(material.id)} aria-label="Marcar como conseguido" className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${checked ? 'border-ink bg-ink text-bone' : 'border-ink/25'}`}>
                            {checked && (
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                                <path d="M20 6 9 17l-5-5" />
                              </svg>
                            )}
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className={`text-sm font-bold ${checked ? 'text-ink/40 line-through' : 'text-ink'}`}>{material.name}</p>
                              <span className="shrink-0 rounded-full bg-ink/5 px-2 py-0.5 font-ui text-[10px] font-bold text-ink/50">
                                {MATERIAL_TYPE_META[material.type]?.label ?? MATERIAL_TYPE_META.otro.label}
                              </span>
                            </div>
                            {details && <p className="mt-0.5 text-xs text-ink/50">{details}</p>}
                            {meta && <p className="mt-0.5 text-xs text-ink/50">{meta}</p>}
                          </div>
                          <div className="flex shrink-0 gap-2">
                            <button type="button" onClick={() => setEditingMaterialId(material.id)} aria-label="Editar material" className="text-ink/40 transition hover:text-ink">
                              <PencilIcon />
                            </button>
                            <button type="button" onClick={() => deleteMaterial(material.id)} aria-label="Eliminar material" className="text-ink/40 transition hover:text-danger">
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
    </div>
  )
}

export default ProjectWorkspacePage
