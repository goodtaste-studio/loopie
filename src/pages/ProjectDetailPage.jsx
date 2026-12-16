import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CRAFT_TYPE_META, DIFFICULTY_META, RECIPIENT_META } from '../data/projects'
import { STATUS_V2, StatusIcon } from '../components/StatusBadge'
import { fetchCounterSections } from '../lib/api/counterSections'
import { fetchNotes } from '../lib/api/notes'
import { fetchMaterials } from '../lib/api/materials'
import { fetchCounterActivityDaysCount } from '../lib/api/counterActivity'
import { unitFor } from '../lib/plural'
import BottomNav from '../components/BottomNav'
import LoadError from '../components/LoadError'
import NotesCard from '../components/NotesCard'
import ProjectFormModal from '../components/ProjectFormModal'
import ShareCardModal from '../components/ShareCardModal'
import Toast from '../components/Toast'

function capitalize(text) {
  return text && text.length ? text[0].toUpperCase() + text.slice(1) : text
}

function ChevronRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px] shrink-0 text-[#B0A99C]">
      <polyline points="9 5 16 12 9 19" />
    </svg>
  )
}

function StateChip({ status }) {
  const meta = STATUS_V2[status]
  if (!meta) return null
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-[10px] py-[5px] font-ui text-[9.5px] font-bold uppercase tracking-[0.08em] ${meta.className}`}>
      {meta.icon && <StatusIcon icon={meta.icon} className="h-[9px] w-[9px]" />}
      {meta.label}
    </span>
  )
}

function BackButton({ onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label="Volver" className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
        <polyline points="15 5 8 12 15 19" />
      </svg>
    </button>
  )
}

function MenuButton({ onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label="Más acciones" aria-haspopup="menu" className="flex h-[38px] w-[38px] shrink-0 items-center justify-center gap-[3px] rounded-xl bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]">
      <span className="h-[3.5px] w-[3.5px] rounded-full bg-current" />
      <span className="h-[3.5px] w-[3.5px] rounded-full bg-current" />
      <span className="h-[3.5px] w-[3.5px] rounded-full bg-current" />
    </button>
  )
}

function ContextMenu({ open, onClose, onEdit, onDuplicate, onArchive, onShare, onDelete, onPause, onResume, onUnarchive, onReopen, canTogglePause, canReopen, isPaused, isArchived }) {
  if (!open) return null
  const item = (icon, label, onSelect, danger) => (
    <button
      type="button"
      onClick={() => {
        onClose()
        onSelect()
      }}
      className={`flex w-full items-center gap-3 px-4 py-3 text-left font-ui text-sm font-medium transition ${danger ? 'text-danger hover:bg-danger/[0.06]' : 'text-ink hover:bg-ink/[0.05]'}`}
    >
      {icon}
      {label}
    </button>
  )
  return createPortal(
    <div className="fixed inset-0 z-40" onClick={onClose}>
      <div
        className="brand-v2 absolute right-4 top-[64px] w-[200px] overflow-hidden rounded-2xl bg-surface py-1.5 shadow-[0_12px_32px_rgba(58,52,46,0.22)] sm:right-[calc(50%-380px)]"
        onClick={(event) => event.stopPropagation()}
      >
        {canTogglePause &&
          (isPaused
            ? item(<StatusIcon icon="play" className="h-[17px] w-[17px]" />, 'Reanudar', onResume)
            : item(<StatusIcon icon="pause" className="h-[17px] w-[17px]" />, 'Pausar', onPause))}
        {canReopen && item(<StatusIcon icon="play" className="h-[17px] w-[17px]" />, 'Reabrir', onReopen)}
        {item(
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]"><path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>,
          'Editar', onEdit,
        )}
        {item(
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>,
          'Duplicar', onDuplicate,
        )}
        {item(
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]"><rect x="3" y="4" width="18" height="5" rx="1.5" /><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" /><path d="M10 13h4" /></svg>,
          isArchived ? 'Desarchivar' : 'Archivar', isArchived ? onUnarchive : onArchive,
        )}
        {item(
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" /></svg>,
          'Compartir', onShare,
        )}
        <div className="my-1.5 h-px bg-ink/10" />
        {item(
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]"><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></svg>,
          'Eliminar', onDelete, true,
        )}
      </div>
    </div>,
    document.body,
  )
}

const SAVE_FAILED = 'No se pudo guardar. Revisa tu conexión.'

function ProjectDetailPage({
  projects,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
  pieceTypes,
  onAddPieceType,
  onRemovePieceType,
  onUpdatePieceTypeColor,
  onReassignPieceType,
  userId,
}) {
  const { id } = useParams()
  const navigate = useNavigate()
  const project = projects.find((p) => p.id === id)

  const [showCondensedTitle, setShowCondensedTitle] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(null)
  const [finishOpen, setFinishOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const [sections, setSections] = useState([])
  const [notes, setNotes] = useState([])
  const [materialsList, setMaterialsList] = useState([])
  const [daysWorked, setDaysWorked] = useState(0)
  const loadedRef = useRef(null)
  const [loadError, setLoadError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const onScroll = () => setShowCondensedTitle(window.scrollY > 70)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!id || loadedRef.current === id) return
    loadedRef.current = id
    setLoadError(false)
    Promise.all([
      fetchCounterSections(id),
      fetchNotes(id),
      fetchMaterials(id),
      fetchCounterActivityDaysCount(id),
    ])
      .then(([sectionsData, notesData, materials, activityDaysCount]) => {
        setSections(sectionsData)
        setNotes(notesData)
        setMaterialsList(materials)
        setDaysWorked(activityDaysCount)
      })
      .catch((error) => {
        console.error(error)
        loadedRef.current = null
        setLoadError(true)
      })
  }, [id, reloadKey])

  const currentCount = project?.currentCount ?? 0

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

  const projectPieceType = pieceTypes.find((pt) => pt.id === project.pieceType)
  const pieceTypeLabel = projectPieceType?.label
  const recipientLabel = RECIPIENT_META[project.recipient]?.label
  const difficultyLabel = DIFFICULTY_META[project.difficulty]?.label
  const craftTypeLabel = CRAFT_TYPE_META[project.craftType]?.label ?? ''
  const isPaused = project.status === 'pausado'
  const isActiveLike = project.status === 'en_progreso' || project.status === 'sin_empezar' || project.status === 'pausado'
  const isArchived = project.status === 'archivado'
  const canReopen = project.status === 'terminado' || project.status === 'abandonado'

  const hasTarget = Boolean(project.targetCount)
  const pct = hasTarget ? Math.min(100, Math.round((currentCount / project.targetCount) * 100)) : 0
  const remaining = hasTarget ? Math.max(0, project.targetCount - currentCount) : null

  const materialSamples = materialsList.slice(0, 3)
  const materialsSummary = materialsList.length > 0
    ? [...new Set(materialsList.map((m) => m.color || m.name))].slice(0, 3).join(', ')
    : 'Sin materiales todavía'

  const showError = (message = SAVE_FAILED) => setToast({ icon: 'warning', message })

  const changeStatus = async (updates) => {
    try {
      await onUpdateProject(project.id, updates)
      return true
    } catch (error) {
      console.error(error)
      showError()
      return false
    }
  }

  // No se guarda en qué estado estaba antes de archivar, se deduce de lo que
  // queda. Con filas contadas vuelve "pausado" y no "en marcha", para que no
  // se cuele solo en la pestaña Contador.
  const handleUnarchive = async () => {
    const status = project.finishedAt ? 'terminado' : currentCount > 0 ? 'pausado' : 'sin_empezar'
    if (await changeStatus({ status })) {
      setToast({ icon: 'check', message: 'Proyecto desarchivado' })
    }
  }

  const handleReopen = async () => {
    if (await changeStatus({ status: 'en_progreso', finishedAt: null })) {
      setToast({ icon: 'check', message: 'Proyecto reabierto' })
    }
  }

  const goToCounter = async () => {
    if (project.status !== 'en_progreso') {
      await onUpdateProject(project.id, { status: 'en_progreso' }).catch(console.error)
    }
    navigate(`/contador/${id}`)
  }

  // Acción directa, sin confirmación (spec: reversible/bajo riesgo). Se
  // queda en el P2 del original — saltar a un duplicado casi idéntico
  // desorienta — y ofrece "Ver"/"Deshacer" en el toast en su lugar.
  const handleDuplicate = async () => {
    let created
    try {
      created = await onAddProject({
        name: `${project.name} (copia)`,
        craftType: project.craftType,
        recipient: project.recipient,
        pieceType: project.pieceType,
        difficulty: project.difficulty,
        unitLabel: project.unitLabel,
        targetCount: project.targetCount,
        status: 'sin_empezar',
      })
    } catch (error) {
      console.error(error)
      showError('No se pudo duplicar. Revisa tu conexión.')
      return
    }
    setToast({
      icon: 'check',
      message: 'Proyecto duplicado',
      actions: [
        { label: 'Ver', tone: 'bone', onClick: () => navigate(`/proyectos/${created.id}`) },
        { label: 'Deshacer', tone: 'lime', onClick: () => onDeleteProject(created.id).catch((error) => {
          console.error(error)
          // En otro tick: Toast se cierra justo después de onClick.
          setTimeout(() => showError('No se pudo deshacer. Revisa tu conexión.'))
        }) },
      ],
    })
  }

  // Acción directa, sin diálogo de confirmación (spec: sin fricción de
  // texto — la reversibilidad la da el Deshacer del snackbar, no un
  // modal previo). Vuelve a P1: quedarse en un P2 recién archivado es un
  // callejón sin salida. El toast en sí vive en ProjectsPage porque la
  // navegación desmonta este componente antes de que pudiera mostrarlo.
  const handleArchive = async () => {
    const previousStatus = project.status
    try {
      await onUpdateProject(project.id, { status: 'archivado' })
    } catch (error) {
      console.error(error)
      showError()
      return
    }
    navigate('/', {
      state: {
        toast: {
          icon: 'archive',
          message: `"${project.name}" archivado`,
          undo: { projectId: project.id, previousStatus },
        },
      },
    })
  }

  const handlePause = () => changeStatus({ status: 'pausado' })

  // Mismo efecto que "Reanudar y contar" en la tarjeta de progreso (que
  // además abre el contador) — este atajo del menú "···" solo reanuda, sin
  // navegar, para quien quiera reanudar sin entrar a contar todavía.
  const handleResume = () => changeStatus({ status: 'en_progreso' })

  const handleMarkFinished = async () => {
    setFinishOpen(false)
    await changeStatus({
      status: 'terminado',
      finishedAt: new Date().toISOString().slice(0, 10),
    })
  }

  const handleDeleteProject = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await onDeleteProject(project.id)
      navigate('/')
    } catch (error) {
      console.error(error)
      setDeleteError('No se pudo eliminar. Revisa tu conexión.')
      setDeleting(false)
    }
  }

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="w-full flex-1 lg:mx-auto lg:max-w-[800px]">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-bone px-4 py-2.5 sm:px-6">
          <BackButton onClick={() => navigate('/')} />
          <div
            className="min-w-0 flex-1 truncate text-center font-journal text-base font-semibold text-ink transition-opacity duration-200"
            style={{ opacity: showCondensedTitle ? 1 : 0 }}
          >
            {project.name}
          </div>
          <MenuButton onClick={() => setMenuOpen(true)} />
        </div>

        <div className="px-4 pb-8 pt-0.5 sm:px-6">
          <div className="mb-3.5 flex flex-wrap items-center gap-2">
            <StateChip status={project.status} />
          </div>

          <h1 className="mb-5 font-journal text-[34px] font-semibold leading-[1.05] tracking-[-0.01em] text-ink">
            {project.name}
          </h1>

          <div className="mb-[22px] rounded-[20px] bg-surface p-5 shadow-[0_3px_14px_rgba(58,52,46,0.07),0_1px_2px_rgba(58,52,46,0.04)]">
            <div className="mb-2.5 font-ui text-[10px] font-bold uppercase tracking-[0.16em] text-[#6F675D]">
              Progreso
            </div>
            <div className="font-ui text-[21px] font-bold leading-none tracking-[-0.01em] text-ink">
              {capitalize(project.unitLabel)} {currentCount}
              {hasTarget && <span className="font-medium text-[#B0A99C]"> / {project.targetCount}</span>}
            </div>

            <div className="my-4 h-[9px] w-full overflow-hidden rounded-[5px] bg-ink/10">
              <div
                className="h-full rounded-[5px] bg-ink"
                style={{ width: hasTarget ? `${pct}%` : '0%' }}
              />
            </div>

            <div className="flex items-center justify-between font-ui text-xs tracking-[0.02em] text-[#7A736A]">
              {hasTarget ? (
                <>
                  <span><b className="font-bold text-ink">{pct}%</b> completado</span>
                  <span>{remaining === 1 ? 'Queda' : 'Quedan'} {remaining} {unitFor(remaining, project.unitLabel)}</span>
                </>
              ) : (
                <span>{currentCount} {unitFor(currentCount, project.unitLabel)} hasta ahora</span>
              )}
            </div>

            {isActiveLike && (
              <>
                <button
                  type="button"
                  onClick={goToCounter}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-[13px] bg-lime py-[13px] font-ui text-[13.5px] font-bold tracking-[0.03em] text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98]"
                >
                  {isPaused ? (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-[17px] w-[17px]">
                      <polygon points="7 5 19 12 7 19" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]">
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M12 8.5v7" />
                      <path d="M8.5 12h7" />
                    </svg>
                  )}
                  {isPaused ? 'Reanudar y contar' : project.status === 'sin_empezar' ? 'Empezar a contar' : 'Seguir contando'}
                </button>
                <div className="mt-[9px] flex items-center justify-center gap-[5px] font-ui text-[10.5px] tracking-[0.04em] text-[#A79E90]">
                  {isPaused ? 'Reactiva el proyecto y abre su contador' : project.status === 'sin_empezar' ? 'Abre el contador de este proyecto' : 'Retoma este proyecto donde lo dejaste'}
                </div>
              </>
            )}

            {(isArchived || canReopen) && (
              <button
                type="button"
                onClick={isArchived ? handleUnarchive : handleReopen}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-[13px] border-[1.5px] border-ink/25 py-[13px] font-ui text-[13.5px] font-bold tracking-[0.03em] text-ink transition active:scale-[0.98]"
              >
                {isArchived ? 'Desarchivar' : 'Reabrir proyecto'}
              </button>
            )}
          </div>

          <div className="mb-[22px] flex flex-col gap-3">
            {loadError ? (
              <LoadError
                message="No hemos podido cargar los apuntes y materiales"
                onRetry={() => setReloadKey((key) => key + 1)}
              />
            ) : (
              <>
                <NotesCard
                  notes={notes}
                  sections={sections}
                  projectId={id}
                  userId={userId}
                  onCreateNote={(created) => setNotes((prev) => [created, ...prev])}
                />

                <Link
                  to={`/proyectos/${id}/materiales`}
                  className="flex items-center gap-[15px] rounded-[18px] bg-surface p-[17px] shadow-[0_3px_14px_rgba(58,52,46,0.07),0_1px_2px_rgba(58,52,46,0.04)] transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-ink/[0.08] text-ink">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-[21px] w-[21px]">
                      <circle cx="7" cy="8" r="3.5" />
                      <path d="M10 8c4 0 7 2 7 6v3" />
                      <circle cx="17" cy="17" r="2" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-journal text-[19px] font-semibold leading-[1.15] text-ink">Materiales</div>
                    <div className="mt-1.5 flex items-center gap-[9px]">
                      {materialSamples.length > 0 && (
                        <span className="inline-flex shrink-0">
                          {materialSamples.map((m, i) => (
                            <span
                              key={m.id}
                              className="h-[15px] w-[15px] rounded-full border-2 border-surface bg-ink/25"
                              style={i > 0 ? { marginLeft: '-6px' } : undefined}
                            />
                          ))}
                        </span>
                      )}
                      <span className="truncate font-ui text-xs tracking-[0.02em] text-[#7A736A]">{materialsSummary}</span>
                    </div>
                  </div>
                  <ChevronRight />
                </Link>
              </>
            )}
          </div>

          <div className="mx-0.5 mb-3 font-ui text-[10px] font-bold uppercase tracking-[0.16em] text-[#6F675D]">
            Ficha
          </div>
          <div className="flex flex-col gap-[13px] rounded-2xl bg-ink/[0.045] px-[18px] py-4">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-ui text-xs tracking-[0.03em] text-[#8A8278]">Categoría</span>
              <span className="text-right font-journal text-[15px] text-ink">{pieceTypeLabel}</span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-ui text-xs tracking-[0.03em] text-[#8A8278]">Técnica</span>
              <span className="text-right font-journal text-[15px] text-ink">{craftTypeLabel}</span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-ui text-xs tracking-[0.03em] text-[#8A8278]">Destinatario</span>
              <span className="text-right font-journal text-[15px] text-ink">{recipientLabel}</span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-ui text-xs tracking-[0.03em] text-[#8A8278]">Dificultad</span>
              <span className="text-right font-journal text-[15px] text-ink">{difficultyLabel}</span>
            </div>
            {project.patternName && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-ui text-xs tracking-[0.03em] text-[#8A8278]">Patrón</span>
                <span className="text-right font-journal text-[15px] text-ink">{project.patternName}</span>
              </div>
            )}
            {project.designer && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-ui text-xs tracking-[0.03em] text-[#8A8278]">Diseñadora/marca</span>
                <span className="text-right font-journal text-[15px] text-ink">{project.designer}</span>
              </div>
            )}
          </div>

          {project.status !== 'terminado' && !isArchived && (
            <button
              type="button"
              onClick={() => setFinishOpen(true)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-ui text-xs font-bold uppercase tracking-[0.06em] text-[#6F675D] transition hover:bg-ink/[0.04]"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                <path d="M6 3v18" />
                <path d="M6 4h11l-2.5 4L17 12H6" />
              </svg>
              Marcar como terminado
            </button>
          )}
        </div>
      </div>

      <BottomNav />

      <ContextMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onEdit={() => setEditOpen(true)}
        onDuplicate={handleDuplicate}
        onArchive={handleArchive}
        onShare={() => setShareOpen(true)}
        onDelete={() => setDeleteOpen(true)}
        onPause={handlePause}
        onResume={handleResume}
        onUnarchive={handleUnarchive}
        onReopen={handleReopen}
        canReopen={canReopen}
        isArchived={isArchived}
        canTogglePause={project.status === 'en_progreso' || project.status === 'pausado'}
        isPaused={isPaused}
      />

      {finishOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={() => setFinishOpen(false)}>
            <div className="brand-v2 w-full max-w-[320px] rounded-2xl bg-bone p-5 text-center shadow-xl" onClick={(event) => event.stopPropagation()}>
              <p className="font-journal text-lg font-semibold text-ink">¿Marcar "{project.name}" como terminado?</p>
              <p className="mt-1.5 font-ui text-sm text-ink/60">Podrás encontrarlo luego filtrando por Terminados.</p>
              <div className="mt-5 flex flex-col gap-2">
                <button type="button" onClick={handleMarkFinished} className="rounded-full bg-ink py-2.5 font-ui text-sm font-bold text-bone transition active:scale-[0.98]">
                  Marcar como terminado
                </button>
                <button type="button" onClick={() => setFinishOpen(false)} className="py-2 font-ui text-sm font-medium text-ink/50 transition hover:text-ink/70">
                  Cancelar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {deleteOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" onClick={() => !deleting && setDeleteOpen(false)}>
            <div className="brand-v2 w-full max-w-[320px] rounded-2xl bg-bone p-5 text-center shadow-xl" onClick={(event) => event.stopPropagation()}>
              <p className="font-journal text-lg font-semibold text-ink">¿Eliminar "{project.name}"?</p>
              <p className="mt-1.5 font-ui text-sm text-ink/60">Se borrarán también su contador, apuntes y materiales. Esta acción no se puede deshacer.</p>
              {deleteError && <p role="alert" className="mt-2 font-ui text-sm text-danger-deep">{deleteError}</p>}
              <div className="mt-5 flex flex-col gap-2">
                <button type="button" onClick={handleDeleteProject} disabled={deleting} className="rounded-full bg-danger py-2.5 font-ui text-sm font-bold text-bone transition active:scale-[0.98] disabled:opacity-50">
                  {deleting ? 'Eliminando...' : 'Eliminar proyecto'}
                </button>
                <button type="button" onClick={() => setDeleteOpen(false)} disabled={deleting} className="py-2 font-ui text-sm font-medium text-ink/50 transition hover:text-ink/70 disabled:opacity-50">
                  Cancelar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        project={project}
        sections={sections}
        materials={materialsList}
        daysWorked={daysWorked}
        pieceTypes={pieceTypes}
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
        onUpdatePieceTypeColor={onUpdatePieceTypeColor}
        onReassignPieceType={onReassignPieceType}
        projects={projects}
      />
    </div>
  )
}

export default ProjectDetailPage
