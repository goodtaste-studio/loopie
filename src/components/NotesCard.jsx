import { useEffect, useRef, useState } from 'react'
import { createNote } from '../lib/api/notes'
import { uploadNotePhoto } from '../lib/api/storage'

// Bloque "Apuntes" embebido en la Ficha del proyecto (handoff
// `design_handoff_ficha_apuntes`, propuesta 1c). Sustituye a Diario.
//
// Estado propio (modo/borrador) se resetea al cambiar de proyecto — ver
// el useEffect keyed en `projectId` más abajo, mismo motivo que el reset
// por project.id en ProjectCounter: navegar de la Ficha de un proyecto a
// la de otro sin pasar por una ruta intermedia no remonta el componente.

function PlusIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-[15px] w-[15px]">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function ChevronDownIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function ChevronUpIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
      <polyline points="18 15 12 9 6 15" />
    </svg>
  )
}

function CameraIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </svg>
  )
}

function CloseIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}

// Mismo trazo que el marcador de "Guardar sección" del contador (ver
// handoff, sección "Componentes compartidos").
function SectionMarkerIcon({ className }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 4h12v17l-6-4-6 4z" />
    </svg>
  )
}

// Ausente si el apunte no tiene sección o si la sección que tenía se
// borró (sectionId queda en null vía on delete set null).
function SectionTag({ sections, sectionId }) {
  if (!sectionId) return null
  const index = sections.findIndex((s) => s.id === sectionId)
  if (index === -1) return null
  const section = sections[index]
  return (
    <span className="inline-flex h-5 shrink-0 items-center gap-1.5 rounded-[6px] bg-ink/[0.07] px-2 font-ui text-[10px] font-bold uppercase tracking-[0.08em] text-[#5F594F]">
      <SectionMarkerIcon className="h-[10px] w-[10px]" />
      {section.name || `Sección ${index + 1}`}
    </span>
  )
}

// Buckets del handoff: Hoy / Ayer / Hace N días / Hace N sem / Hace N
// mes(es) — deliberadamente más grueso que formatRelativeTime.js (que da
// "hace 5 min"/"hace 2 h"), porque aquí no interesa la granularidad de
// horas. No se reutiliza ese helper para no cambiar su comportamiento en
// los sitios que ya lo usan (ProjectCard...).
function formatNoteDate(isoString) {
  const then = new Date(isoString)
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(then)) / 86400000)

  if (diffDays <= 0) return 'Hoy'
  if (diffDays === 1) return 'Ayer'
  if (diffDays < 7) return `Hace ${diffDays} días`
  const weeks = Math.floor(diffDays / 7)
  if (weeks < 5) return `Hace ${weeks} sem`
  const months = Math.floor(diffDays / 30)
  return `Hace ${months} ${months === 1 ? 'mes' : 'meses'}`
}

function EmptyState({ onAdd }) {
  return (
    <div className="p-[17px]">
      <div className="font-journal text-[18px] font-bold text-ink">Apuntes</div>
      <p className="mt-1.5 font-ui text-[13px] leading-[1.5] text-[#6F6A60]">
        Medidas, cambios sobre el patrón, dudas para más tarde. Con una foto si hace falta.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="mt-3.5 flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-dashed border-[#C9C2B6] font-ui text-[13.5px] font-bold text-ink"
      >
        <PlusIcon />
        Añadir el primer apunte
      </button>
    </div>
  )
}

function CollapsedState({ notes, sections, onAdd, onExpand }) {
  const total = notes.length
  const withPhoto = notes.filter((n) => n.photoUrl)
  const photoStrip = withPhoto.slice(0, 3)
  const extraPhotoCount = withPhoto.length - photoStrip.length
  const latest = notes[0]

  return (
    <div className="p-[17px] pb-0">
      <div className="flex items-center gap-2">
        <div className="font-journal text-[18px] font-bold text-ink">Apuntes</div>
        <span className="font-ui text-xs text-[#A9A296]">{total}</span>
        <div className="flex-1" />
        <button
          type="button"
          onClick={onAdd}
          aria-label="Añadir apunte"
          className="relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[11px] bg-[#F0EEE8] text-ink before:absolute before:-inset-[5px] before:content-['']"
        >
          <PlusIcon />
        </button>
      </div>

      {photoStrip.length > 0 && (
        <div className="mt-[13px] flex gap-[7px]">
          {photoStrip.map((note) => (
            <div key={note.id} className="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[11px] bg-ink/[0.06]">
              <img src={note.photoUrl} alt="" className="h-full w-full object-cover" />
            </div>
          ))}
          {extraPhotoCount > 0 && (
            <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[11px] bg-[#F0EEE8] font-ui text-[13px] font-bold text-[#6F6A60]">
              +{extraPhotoCount}
            </div>
          )}
        </div>
      )}

      {latest && (
        <div className="mt-3.5 border-t border-[rgba(51,47,40,0.08)] pt-[13px]">
          <div className="font-ui text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#A9A296]">
            Último
          </div>
          {latest.text && (
            <p className="mt-1 font-ui text-[13.5px] leading-[1.42] text-ink">{latest.text}</p>
          )}
          <div className="mt-1.5 flex items-center gap-2">
            <SectionTag sections={sections} sectionId={latest.sectionId} />
            <span className="font-ui text-[10px] font-bold uppercase tracking-[0.1em] text-[#A9A296]">
              {formatNoteDate(latest.createdAt)}
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={onExpand}
        className="mt-3.5 flex w-full items-center justify-center gap-1 border-t border-[rgba(51,47,40,0.08)] py-[13px] font-ui text-xs font-bold uppercase tracking-[0.08em] text-[#5F594F]"
      >
        Ver los {total}
        <ChevronDownIcon />
      </button>
    </div>
  )
}

function NoteRow({ note, sections, isFirst }) {
  const hasPhoto = Boolean(note.photoUrl)
  const hasText = Boolean(note.text)
  const thumbSize = hasText && hasPhoto ? 'h-[52px] w-[52px] rounded-[10px]' : 'h-[84px] w-[84px] rounded-[10px]'

  return (
    <div className={`flex gap-3 py-[13px] ${isFirst ? '' : 'border-t border-[rgba(51,47,40,0.08)]'}`}>
      {hasPhoto && (
        <div className={`shrink-0 overflow-hidden bg-ink/[0.06] ${thumbSize}`}>
          <img src={note.photoUrl} alt="" className="h-full w-full object-cover" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        {hasText && <p className="font-ui text-[13.5px] leading-[1.42] text-ink">{note.text}</p>}
        <div className="mt-[7px] flex items-center gap-2">
          <SectionTag sections={sections} sectionId={note.sectionId} />
          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.1em] text-[#A9A296]">
            {formatNoteDate(note.createdAt)}
          </span>
        </div>
      </div>
    </div>
  )
}

function ExpandedState({ notes, sections, onCollapse }) {
  return (
    <div className="p-[17px] pb-0">
      <div className="flex items-center gap-2">
        <div className="font-journal text-[18px] font-bold text-ink">Apuntes</div>
        <span className="font-ui text-xs text-[#A9A296]">{notes.length}</span>
      </div>

      <div>
        {notes.map((note, i) => (
          <NoteRow key={note.id} note={note} sections={sections} isFirst={i === 0} />
        ))}
      </div>

      <button
        type="button"
        onClick={onCollapse}
        className="flex w-full items-center justify-center gap-1 border-t border-[rgba(51,47,40,0.08)] py-[13px] font-ui text-xs font-bold uppercase tracking-[0.08em] text-[#5F594F]"
      >
        Ver menos
        <ChevronUpIcon />
      </button>
    </div>
  )
}

function SectionChip({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] px-3 font-ui text-[12.5px] transition ${
        active ? 'bg-ink font-bold text-[#F2EEE4]' : 'bg-ink/[0.06] font-medium text-[#5F594F]'
      }`}
    >
      {label !== 'Sin sección' && (
        <SectionMarkerIcon className={`h-[10px] w-[10px] ${active ? 'text-[#F2EEE4]' : 'text-[#8C8579]'}`} />
      )}
      {label}
    </button>
  )
}

function NewNoteForm({ projectId, userId, sections, onClose, onSaved }) {
  const [text, setText] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [sectionId, setSectionId] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  const handlePickPhoto = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const removePhoto = () => {
    setPhotoFile(null)
    setPhotoPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const canSave = Boolean(text.trim() || photoFile)

  const handleSave = async () => {
    if (!canSave || isSaving) return
    setIsSaving(true)
    setError(null)
    try {
      const photoUrl = photoFile ? await uploadNotePhoto(photoFile, userId) : null
      const created = await createNote(projectId, {
        text: text.trim() || null,
        photoUrl,
        sectionId,
      })
      onSaved(created)
    } catch (err) {
      console.error(err)
      setError('No se pudo guardar el apunte. Intenta de nuevo.')
      setIsSaving(false)
    }
  }

  return (
    <div className="p-[17px]">
      <div className="flex items-center justify-between">
        <div className="font-journal text-[18px] font-bold text-ink">Nuevo apunte</div>
        <button type="button" onClick={onClose} className="font-ui text-[12.5px] font-medium text-[#6F6A60]">
          Cerrar
        </button>
      </div>

      <textarea
        ref={textareaRef}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Anota una medida, un ajuste…"
        rows={3}
        className="mt-3.5 min-h-[78px] w-full resize-none rounded-[14px] bg-[#F3F0EA] p-[13px_14px] font-ui text-[13.5px] leading-[1.42] text-ink placeholder:text-[#8A8278] focus:outline-none"
      />

      <div className="mt-2.5">
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePickPhoto} className="hidden" />
        {photoPreview ? (
          <div className="relative h-[58px] w-[58px]">
            <img src={photoPreview} alt="" className="h-full w-full rounded-[11px] object-cover" />
            <button
              type="button"
              onClick={removePhoto}
              aria-label="Quitar foto"
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[#F3F0EA]"
            >
              <CloseIcon className="h-[10px] w-[10px]" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-[58px] w-[58px] flex-col items-center justify-center gap-0.5 rounded-[11px] border-[1.5px] border-dashed border-[#C9C2B6] text-[#8C8579]"
          >
            <CameraIcon className="h-[17px] w-[17px]" />
            <span className="font-ui text-[9.5px]">Foto</span>
          </button>
        )}
      </div>

      {sections.length > 0 ? (
        <div className="mt-4">
          <div className="mb-2 font-ui text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#6F6A60]">
            Sección
          </div>
          <div className="flex flex-wrap gap-[7px]">
            <SectionChip label="Sin sección" active={sectionId === null} onClick={() => setSectionId(null)} />
            {sections.map((section, i) => (
              <SectionChip
                key={section.id}
                label={section.name || `Sección ${i + 1}`}
                active={sectionId === section.id}
                onClick={() => setSectionId(section.id)}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 flex items-start gap-2.5 rounded-[12px] bg-ink/[0.045] p-[12px_13px]">
          <SectionMarkerIcon className="mt-[1px] h-[13px] w-[13px] shrink-0 text-[#A9A296]" />
          <p className="font-ui text-xs leading-[1.45] text-[#6F6A60]">
            Cuando guardes secciones en el contador podrás asociarlas aquí.
          </p>
        </div>
      )}

      {error && <p className="mt-3 font-ui text-xs text-danger">{error}</p>}

      <div className="mt-4 flex items-center justify-end gap-4">
        <button type="button" onClick={onClose} className="font-ui text-[13px] font-medium text-[#6F6A60]">
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!canSave || isSaving}
          className="flex h-10 items-center justify-center rounded-xl bg-ink px-[18px] font-ui text-[13px] font-bold text-[#F2EEE4] disabled:opacity-40"
        >
          {isSaving ? 'Guardando...' : 'Guardar apunte'}
        </button>
      </div>
    </div>
  )
}

function NotesCard({ notes, sections, projectId, userId, onCreateNote }) {
  const [modo, setModo] = useState('colapsado')

  useEffect(() => {
    setModo('colapsado')
  }, [projectId])

  const handleSaved = (created) => {
    onCreateNote(created)
    setModo('colapsado')
  }

  return (
    <div className="rounded-[20px] bg-surface shadow-[0_6px_20px_rgba(51,47,40,0.05)]">
      {modo === 'nuevo' ? (
        <NewNoteForm
          projectId={projectId}
          userId={userId}
          sections={sections}
          onClose={() => setModo('colapsado')}
          onSaved={handleSaved}
        />
      ) : notes.length === 0 ? (
        <EmptyState onAdd={() => setModo('nuevo')} />
      ) : modo === 'desplegado' ? (
        <ExpandedState notes={notes} sections={sections} onCollapse={() => setModo('colapsado')} />
      ) : (
        <CollapsedState
          notes={notes}
          sections={sections}
          onAdd={() => setModo('nuevo')}
          onExpand={() => setModo('desplegado')}
        />
      )}
    </div>
  )
}

export default NotesCard
