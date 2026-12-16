import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BottomNav from '../components/BottomNav'
import FilterBar from '../components/FilterBar'
import ProjectCard from '../components/ProjectCard'
import ProjectFormModal from '../components/ProjectFormModal'
import Toast from '../components/Toast'
import { projectMatchesFilters } from '../data/projects'

// "archivado" solo aparece aquí cuando el filtro Estado: Archivados está
// activo — projectMatchesFilters lo excluye de "Todos" a propósito, así
// que en la práctica esta sección nunca convive con las demás.
const SECTION_ORDER = ['en_progreso', 'pausado', 'sin_empezar', 'terminado', 'abandonado', 'archivado']
const SECTION_LABELS = {
  en_progreso: 'En marcha',
  pausado: 'Pausados',
  sin_empezar: 'Sin empezar',
  terminado: 'Terminados',
  abandonado: 'Abandonados',
  archivado: 'Archivados',
}

function ProjectsPage({
  projects,
  onAddProject,
  onUpdateProject,
  pieceTypes,
  onAddPieceType,
  onRemovePieceType,
  onUpdatePieceTypeColor,
  onReassignPieceType,
  userId,
  isAnonymous,
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const [selectedStatus, setSelectedStatus] = useState('todos')
  const [selectedCraftType, setSelectedCraftType] = useState('todas')
  const [selectedRecipients, setSelectedRecipients] = useState([])
  const [selectedPieceTypeIds, setSelectedPieceTypeIds] = useState([])
  const [selectedDifficulties, setSelectedDifficulties] = useState([])
  const [createOpen, setCreateOpen] = useState(false)
  const [sortMode, setSortMode] = useState('recientes')
  const [toast, setToast] = useState(null)

  // El toast de "archivado" nace en ProjectDetailPage, pero la navegación a
  // "/" desmonta ese componente antes de que pudiera mostrarlo — viaja
  // como `location.state` (solo datos planos: la acción real de Deshacer
  // se construye aquí, donde sí tenemos `onUpdateProject`). Se limpia el
  // state con `replace` para que un refresco o "atrás" no lo repita.
  useEffect(() => {
    const incoming = location.state?.toast
    if (!incoming) return
    setToast({
      icon: incoming.icon,
      message: incoming.message,
      actions: incoming.undo
        ? [
            {
              label: 'Deshacer',
              tone: 'lime',
              onClick: () =>
                onUpdateProject(incoming.undo.projectId, {
                  status: incoming.undo.previousStatus,
                }).catch((error) => {
                  console.error(error)
                  setToast({ icon: 'warning', message: 'No se pudo deshacer. Revisa tu conexión.' })
                }),
            },
          ]
        : [],
    })
    navigate(location.pathname, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state])

  const handleApplyFilters = (next) => {
    setSelectedStatus(next.status)
    setSelectedCraftType(next.craftType)
    setSelectedRecipients(next.recipients)
    setSelectedPieceTypeIds(next.pieceTypeIds)
    setSelectedDifficulties(next.difficulties)
    setSortMode(next.sortMode)
  }

  const filteredProjects = useMemo(() => {
    return projects.filter((project) =>
      projectMatchesFilters(project, {
        status: selectedStatus,
        craftType: selectedCraftType,
        recipients: selectedRecipients,
        pieceTypeIds: selectedPieceTypeIds,
        difficulties: selectedDifficulties,
      }),
    )
  }, [
    projects,
    selectedStatus,
    selectedCraftType,
    selectedRecipients,
    selectedPieceTypeIds,
    selectedDifficulties,
  ])

  const sortedProjects = useMemo(() => {
    const list = [...filteredProjects]
    if (sortMode === 'nombre') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    } else {
      list.sort(
        (a, b) => new Date(b.lastActivityAt) - new Date(a.lastActivityAt),
      )
    }
    return list
  }, [filteredProjects, sortMode])

  const sections = useMemo(() => {
    return SECTION_ORDER.map((status) => ({
      status,
      label: SECTION_LABELS[status],
      projects: sortedProjects.filter((project) => project.status === status),
    })).filter((section) => section.projects.length > 0)
  }, [sortedProjects])

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="relative flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[800px]">
        <div className="flex flex-1 flex-col px-4 pb-24 pt-6 sm:px-6">
          <div className="mb-4 flex shrink-0 items-center">
            <span className="font-signature text-[33px] font-semibold leading-none tracking-[-0.02em] text-ink">
              loopie
            </span>
          </div>

          {isAnonymous && (
            <div className="mb-3.5 flex shrink-0 items-center gap-[11px] rounded-[14px] border-[1.5px] border-ink/[0.22] px-[13px] py-[11px]">
              <p className="min-w-0 flex-1 font-ui text-[11.5px] leading-[1.35] text-[#5A544C]">
                <b className="font-bold text-ink">Modo invitado</b> — crea una
                cuenta para no perder tus proyectos.
              </p>
              <Link
                to="/registro"
                className="shrink-0 whitespace-nowrap rounded-full bg-ink/[0.09] px-3 py-2.5 font-ui text-[11px] font-bold uppercase tracking-wide text-ink"
              >
                Crear cuenta
              </Link>
            </div>
          )}

          {projects.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
              <div
                aria-hidden="true"
                className="mb-[34px] select-none font-signature text-[150px] font-bold leading-[0.8] tracking-[-0.04em] text-ink opacity-10"
              >
                lo
              </div>
              <h2 className="text-balance font-journal text-[29px] font-semibold leading-[1.12] tracking-[-0.01em] text-ink">
                Aquí no hay nada…
                <br />
                todavía
              </h2>
              <p className="mt-3 max-w-[280px] font-ui text-[13.5px] leading-[1.5] text-[#6F675D]">
                Crea tu primer proyecto y Loopie llevará la cuenta de cada
                fila, vuelta y granny por ti.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-[30px] inline-flex h-[54px] items-center gap-[9px] rounded-full bg-lime py-3 pl-[22px] pr-[26px] shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition hover:scale-[1.02] active:scale-95"
              >
                <span className="font-ui text-[26px] font-medium leading-none text-ink">
                  +
                </span>
                <span className="font-ui text-[15px] font-bold tracking-wide text-ink">
                  Crear primer proyecto
                </span>
              </button>
            </div>
          ) : (
            <>
              <div className="mb-3.5 shrink-0">
                <FilterBar
                  selectedStatus={selectedStatus}
                  onStatusChange={setSelectedStatus}
                  selectedCraftType={selectedCraftType}
                  selectedRecipients={selectedRecipients}
                  selectedPieceTypeIds={selectedPieceTypeIds}
                  selectedDifficulties={selectedDifficulties}
                  sortMode={sortMode}
                  projects={projects}
                  pieceTypes={pieceTypes}
                  onApplyFilters={handleApplyFilters}
                />
              </div>

              <div className="mb-3 flex shrink-0 justify-end">
                <div className="inline-flex items-center gap-0.5 rounded-[9px] bg-ink/[0.07] p-[3px] font-ui text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSortMode('recientes')}
                    className={`flex h-[26px] items-center gap-1 whitespace-nowrap rounded-[7px] px-2.5 transition ${
                      sortMode === 'recientes'
                        ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(58,52,46,0.12)]'
                        : 'text-ink/50'
                    }`}
                  >
                    Recientes <span className="text-xs">↓</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortMode('nombre')}
                    className={`flex h-[26px] items-center whitespace-nowrap rounded-[7px] px-2.5 transition ${
                      sortMode === 'nombre'
                        ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(58,52,46,0.12)]'
                        : 'text-ink/50'
                    }`}
                  >
                    A–Z
                  </button>
                </div>
              </div>

              <p className="mb-3 shrink-0 font-ui text-xs text-ink/40">
                {filteredProjects.length} de {projects.length} {projects.length === 1 ? 'proyecto' : 'proyectos'}
              </p>

              {sections.length > 0 ? (
                <div className="space-y-8">
                  {sections.map((section) => (
                    <div key={section.status}>
                      <p className="mb-3 font-ui text-xs font-bold uppercase tracking-wide text-ink/50">
                        {section.label} · {section.projects.length}
                      </p>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {section.projects.map((project) => (
                          <ProjectCard
                            key={project.id}
                            project={project}
                            pieceTypes={pieceTypes}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-ink/15 py-16 text-center font-journal text-ink/50">
                  No hay proyectos con estos filtros.
                </div>
              )}
            </>
          )}
        </div>

        {projects.length > 0 && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            aria-label="Crear proyecto"
            className="fixed bottom-[88px] right-5 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-lime text-ink shadow-[0_10px_24px_rgba(58,52,46,0.28),0_2px_6px_rgba(58,52,46,0.16)] transition hover:scale-105 active:scale-95"
          >
            <span className="font-ui text-[30px] font-medium leading-none text-ink">
              +
            </span>
          </button>
        )}
      </div>

      <BottomNav active="proyectos" />

      <ProjectFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSave={async (project) => {
          await onAddProject(project)
          setCreateOpen(false)
        }}
        userId={userId}
        pieceTypes={pieceTypes}
        onAddPieceType={onAddPieceType}
        onRemovePieceType={onRemovePieceType}
        onUpdatePieceTypeColor={onUpdatePieceTypeColor}
        onReassignPieceType={onReassignPieceType}
        projects={projects}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}

export default ProjectsPage
