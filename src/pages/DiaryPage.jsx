import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  fetchDiaryEntries,
  createDiaryEntry,
  updateDiaryEntry as updateDiaryEntryRow,
  deleteDiaryEntry as deleteDiaryEntryRow,
  addDiaryPhoto,
  deleteDiaryPhoto,
} from '../lib/api/diaryEntries'
import { uploadDiaryPhoto, deleteDiaryPhotoFile } from '../lib/api/storage'
import Toast from '../components/Toast'

// Ventana de gracia para "Deshacer" en Eliminar — el borrado real en
// Supabase se retrasa este tiempo exacto para caber en la misma ventana
// visual del toast (ver Toast.jsx). Mismo patrón que Materiales.
const DELETE_GRACE_MS = 4000

// Tope de fotos por entrada — suficiente para un puñado de fotos de un
// avance sin convertir el compositor en una subida masiva. La tira de
// miniaturas en la lista ya resuelve "muchas fotos" con "+N" en vez de
// dejar crecer el compositor sin límite.
const MAX_PHOTOS = 6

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

function TrashIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  )
}

function DocumentIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#B0A99C" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="M9 13h6M9 17h6" />
    </svg>
  )
}

function CameraIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="14" r="3.5" />
    </svg>
  )
}

// "Hoy · 14:20" / "Ayer · 21:05" / "3 de marzo · 09:10" — el propio
// componente aplica text-transform:uppercase, así que se escribe en
// minúsculas aquí (mismo criterio que el resto de labels de la app).
function formatEntryTimestamp(createdAt) {
  const date = new Date(createdAt)
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const time = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })

  if (date.toDateString() === now.toDateString()) return `Hoy · ${time}`
  if (date.toDateString() === yesterday.toDateString()) return `Ayer · ${time}`
  return `${date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })} · ${time}`
}

// Pantalla completa a modo lightbox — swipe nativo vía scroll-snap
// horizontal (sin librería de gestos), un IntersectionObserver por
// slide actualiza el contador "N / M". Se abre siempre sobre las fotos
// de UNA entrada, nunca mezcladas entre entradas.
function PhotoLightbox({ photos, initialIndex, onClose }) {
  const [activeIndex, setActiveIndex] = useState(initialIndex)
  const containerRef = useRef(null)
  const slideRefs = useRef([])

  useEffect(() => {
    slideRefs.current[initialIndex]?.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    const observer = new IntersectionObserver(
      (observerEntries) => {
        observerEntries.forEach((observerEntry) => {
          if (observerEntry.isIntersecting && observerEntry.intersectionRatio > 0.6) {
            setActiveIndex(Number(observerEntry.target.dataset.index))
          }
        })
      },
      { root: container, threshold: 0.6 },
    )
    slideRefs.current.forEach((slideEl) => slideEl && observer.observe(slideEl))
    return () => observer.disconnect()
  }, [photos.length])

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-ink">
      <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-bone/10 text-bone transition hover:bg-bone/15"
        >
          <CloseIcon />
        </button>
        {photos.length > 1 && (
          <span className="font-ui text-[12px] font-bold tracking-[0.04em] text-bone/60">
            {activeIndex + 1} / {photos.length}
          </span>
        )}
        <div className="h-9 w-9" />
      </div>
      <div
        ref={containerRef}
        className="flex flex-1 snap-x snap-mandatory overflow-x-auto"
        style={{ scrollbarWidth: 'none' }}
      >
        {photos.map((photo, i) => (
          <div
            key={photo.id}
            ref={(el) => {
              slideRefs.current[i] = el
            }}
            data-index={i}
            className="flex h-full w-full shrink-0 snap-center items-center justify-center px-4"
          >
            <img src={photo.url} alt="" className="max-h-full max-w-full object-contain" />
          </div>
        ))}
      </div>
    </div>,
    document.body,
  )
}

const NOTE_FORM_ID = 'diary-note-form'

// Pantalla completa de nota (handoff `design_handoff_crear_diario_materiales`,
// extendida con fotos por el handoff "Diario fotográfico") — "Nueva nota"
// (sin `entry`) o "Editar nota" (con `entry`), misma pantalla en ambos
// casos. La fecha nunca es editable: para una nota nueva se muestra la
// hora real en vivo; al editar, la de creación original de esa entrada.
function NoteEditor({ entry, onSave, onClose }) {
  const isEditMode = !!entry
  const [text, setText] = useState(entry?.note ?? '')
  const [photos, setPhotos] = useState(entry?.photos ?? [])
  const [isSaving, setIsSaving] = useState(false)
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false)
  const initialText = useRef(entry?.note ?? '')
  const initialPhotoIds = useRef((entry?.photos ?? []).map((p) => p.id))
  const fileInputRef = useRef(null)
  const timestamp = isEditMode ? formatEntryTimestamp(entry.createdAt) : formatEntryTimestamp(new Date().toISOString())

  const photosChanged =
    photos.length !== initialPhotoIds.current.length ||
    photos.some((p, i) => p.id !== initialPhotoIds.current[i])
  const isDirty = text !== initialText.current || photosChanged

  const handleCloseRequest = () => {
    if (isDirty) {
      setDiscardConfirmOpen(true)
    } else {
      onClose()
    }
  }

  const handleFilesSelected = (event) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    const remaining = MAX_PHOTOS - photos.length
    if (remaining <= 0 || files.length === 0) return
    const added = files.slice(0, remaining).map((file) => ({ url: URL.createObjectURL(file), file }))
    setPhotos((prev) => [...prev, ...added])
  }

  const removePhoto = (index) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!text.trim() || isSaving) return
    setIsSaving(true)
    try {
      await onSave({ text: text.trim(), photos })
    } finally {
      setIsSaving(false)
    }
  }

  return createPortal(
    <div className="brand-v2 fixed inset-0 z-50 flex flex-col bg-bone">
      <form id={NOTE_FORM_ID} onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden px-4 pb-6 pt-6 sm:px-6">
        <div className="mx-auto flex w-full flex-1 flex-col overflow-hidden lg:max-w-[800px]">
          <div className="mb-6 flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={handleCloseRequest}
              aria-label="Cerrar sin guardar"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
            >
              <CloseIcon />
            </button>
          </div>

          <h1 className="mb-1.5 shrink-0 font-journal text-[31px] font-semibold leading-[1.05] tracking-[-0.01em] text-ink">
            {isEditMode ? 'Editar nota' : 'Nueva nota'}
          </h1>
          <p className="mb-5 shrink-0 font-ui text-[13px] text-ink/40">
            {timestamp} · la fecha se pone sola
          </p>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="¿Qué avanzaste hoy?"
              autoFocus
              className="min-h-[160px] shrink-0 resize-none rounded-[14px] border-[1.5px] border-ink/20 bg-surface px-4 py-3.5 font-journal text-[17px] leading-[1.45] text-ink placeholder:text-ink/40 focus:border-ink focus:outline-none focus:shadow-[0_0_0_3px_rgba(58,52,46,0.12)]"
            />

            <div className="mt-5 shrink-0">
              <p className="mb-2 font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-ink/40">
                Fotos <span className="text-ink/25">· opcional</span>
              </p>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {photos.map((photo, i) => (
                  <div key={photo.id ?? photo.url} className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-ink/[0.06]">
                    <img src={photo.url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      aria-label="Quitar foto"
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-bone shadow-[0_1px_4px_rgba(58,52,46,0.35)]"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="h-2.5 w-2.5">
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
                {photos.length < MAX_PHOTOS && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Añadir foto"
                    className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-xl border-[1.5px] border-dashed border-ink/30 text-ink/45 transition hover:border-ink/50 hover:text-ink/60"
                  >
                    <CameraIcon className="h-5 w-5" />
                  </button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </form>

      <div className="shrink-0 px-4 pb-6 sm:px-6">
        <div className="mx-auto w-full lg:max-w-[800px]">
          <button
            type="submit"
            form={NOTE_FORM_ID}
            disabled={!text.trim() || isSaving}
            className="flex h-14 w-full items-center justify-center rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98] disabled:opacity-40 disabled:shadow-none"
          >
            {isSaving ? 'Guardando...' : 'Guardar nota'}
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

function DiaryPage({ projects, userId }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = projects.find((p) => p.id === id)

  const [entries, setEntries] = useState([])
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState(null)
  const [toast, setToast] = useState(null)
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    if (!id) return
    let isMounted = true
    fetchDiaryEntries(id)
      .then((data) => {
        if (isMounted) setEntries([...data].reverse())
      })
      .catch((error) => console.error(error))
    return () => {
      isMounted = false
    }
  }, [id])

  const openNew = () => {
    setEditingEntry(null)
    setEditorOpen(true)
  }

  const openEdit = (entry) => {
    setEditingEntry(entry)
    setEditorOpen(true)
  }

  const openLightbox = (photos, index) => {
    setLightbox({ photos, index })
  }

  // Sube los ficheros nuevos (los que traen `file`, aún sin subir) y crea
  // su fila en diary_photos; las fotos ya existentes (con `id`, sin
  // `file`) no se tocan. Se sube en paralelo — no hay orden que preservar
  // entre sí, solo `position` para el orden final dentro de la entrada.
  const uploadNewPhotos = async (diaryEntryId, photos, positionOffset) => {
    const newOnes = photos.filter((p) => p.file)
    return Promise.all(
      newOnes.map(async (photo, i) => {
        const url = await uploadDiaryPhoto(photo.file, userId)
        return addDiaryPhoto(diaryEntryId, url, positionOffset + i)
      }),
    )
  }

  const handleSaveNote = async ({ text, photos }) => {
    if (editingEntry) {
      const keptPhotos = photos.filter((p) => p.id)
      const keptIds = new Set(keptPhotos.map((p) => p.id))
      const removedPhotos = (editingEntry.photos ?? []).filter((p) => !keptIds.has(p.id))

      await updateDiaryEntryRow(editingEntry.id, text)
      // Quitar una foto al editar es un borrado real e inmediato (sin
      // ventana de Deshacer, esa la da el propio flujo de descartar
      // cambios del editor) — hay que limpiar la fila Y el archivo del
      // bucket, si no se queda huérfano.
      await Promise.all(
        removedPhotos.map((photo) =>
          Promise.all([deleteDiaryPhoto(photo.id), deleteDiaryPhotoFile(photo.url)]),
        ),
      )
      const uploaded = await uploadNewPhotos(editingEntry.id, photos, keptPhotos.length)
      const finalPhotos = [...keptPhotos, ...uploaded]

      setEntries((prev) =>
        prev.map((e) => (e.id === editingEntry.id ? { ...e, note: text, photos: finalPhotos } : e)),
      )
    } else {
      const created = await createDiaryEntry(project.id, text)
      const uploaded = await uploadNewPhotos(created.id, photos, 0)
      setEntries((prev) => [{ ...created, photos: uploaded }, ...prev])
    }
    setEditorOpen(false)
  }

  // Directo + Deshacer (mismo Toast que Duplicar/Archivar) en vez de
  // confirmación previa — ver DELETE_GRACE_MS arriba. Las filas de
  // diary_photos caen solas por cascade al borrar la entrada, pero los
  // ARCHIVOS del bucket no — hay que borrarlos aparte o quedan huérfanos.
  // El "Deshacer" nunca llega a tocar Supabase si llega a tiempo.
  const deleteEntry = (entryId) => {
    const entry = entries.find((e) => e.id === entryId)
    if (!entry) return
    setEntries((prev) => prev.filter((e) => e.id !== entryId))

    const timer = setTimeout(() => {
      Promise.all([
        deleteDiaryEntryRow(entryId),
        ...(entry.photos ?? []).map((photo) => deleteDiaryPhotoFile(photo.url)),
      ]).catch(console.error)
    }, DELETE_GRACE_MS)

    setToast({
      icon: 'trash',
      message: 'Nota eliminada',
      actions: [
        {
          label: 'Deshacer',
          tone: 'lime',
          onClick: () => {
            clearTimeout(timer)
            setEntries((prev) => {
              const index = prev.findIndex((e) => new Date(e.createdAt) < new Date(entry.createdAt))
              const at = index === -1 ? prev.length : index
              return [...prev.slice(0, at), entry, ...prev.slice(at)]
            })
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
            Diario
          </h1>
          <p className="mb-6 mt-1 font-ui text-sm text-ink/40">
            {entries.length} {entries.length === 1 ? 'entrada' : 'entradas'}
          </p>

          {entries.length === 0 ? (
            <div className="flex flex-col items-center px-4 pt-10 text-center">
              <div className="mb-5 flex h-[78px] w-[78px] items-center justify-center rounded-[24px] bg-ink/[0.06]">
                <DocumentIcon />
              </div>
              <h2 className="mb-2 font-journal text-[21px] font-semibold text-ink">Aún no hay notas</h2>
              <p className="max-w-[280px] font-ui text-[13.5px] leading-[1.5] text-ink/50">
                Apunta cómo va el proyecto: un avance, un fallo, una idea. La fecha se pone sola.
              </p>
              <button
                type="button"
                onClick={openNew}
                className="mt-7 flex h-14 w-full max-w-[280px] items-center justify-center gap-2 rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98]"
              >
                <PlusIcon />
                Añadir primera nota
              </button>
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {entries.map((entry) => {
                const photos = entry.photos ?? []
                const visiblePhotos = photos.slice(0, 3)
                const extraCount = photos.length - visiblePhotos.length
                return (
                  <li
                    key={entry.id}
                    className="rounded-[18px] bg-surface p-[17px] shadow-[0_3px_14px_rgba(58,52,46,0.07),0_1px_2px_rgba(58,52,46,0.04)]"
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <span className="font-ui text-[10px] font-bold uppercase tracking-[0.09em] text-[#A79E90]">
                        {formatEntryTimestamp(entry.createdAt)}
                      </span>
                      <div className="flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(entry)}
                          aria-label="Editar entrada"
                          className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink/40 transition hover:bg-ink/[0.06] hover:text-ink"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteEntry(entry.id)}
                          aria-label="Eliminar entrada"
                          className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] text-ink/40 transition hover:bg-danger/10 hover:text-danger"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>
                    <p className="font-journal text-[17px] leading-[1.45] text-ink">{entry.note}</p>

                    {visiblePhotos.length > 0 && (
                      <div className="mt-3 flex gap-2">
                        {visiblePhotos.map((photo, i) => {
                          const showOverlay = i === visiblePhotos.length - 1 && extraCount > 0
                          return (
                            <button
                              key={photo.id}
                              type="button"
                              onClick={() => openLightbox(photos, i)}
                              aria-label="Ver foto"
                              className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl"
                            >
                              <img src={photo.url} alt="" className="h-full w-full object-cover" />
                              {showOverlay && (
                                <span className="absolute inset-0 flex items-center justify-center bg-ink/55 font-ui text-[13px] font-bold text-bone">
                                  +{extraCount}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {entries.length > 0 && (
        <div className="fixed inset-x-0 bottom-[26px] px-4 sm:px-6">
          <div className="mx-auto w-full lg:max-w-[800px]">
            <button
              type="button"
              onClick={openNew}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98]"
            >
              <PlusIcon />
              Añadir nota
            </button>
          </div>
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      {editorOpen && (
        <NoteEditor
          entry={editingEntry}
          onSave={handleSaveNote}
          onClose={() => setEditorOpen(false)}
        />
      )}

      {lightbox && (
        <PhotoLightbox
          photos={lightbox.photos}
          initialIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  )
}

export default DiaryPage
