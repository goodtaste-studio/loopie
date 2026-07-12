import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import FilterBar from '../components/FilterBar'
import ProjectCard from '../components/ProjectCard'
import ProjectFormModal from '../components/ProjectFormModal'

function ProjectsPage({
  projects,
  onAddProject,
  pieceTypes,
  onAddPieceType,
  onRemovePieceType,
  userId,
  isAnonymous,
  email,
}) {
  const [selectedStatus, setSelectedStatus] = useState('todos')
  const [selectedRecipients, setSelectedRecipients] = useState([])
  const [selectedPieceTypeIds, setSelectedPieceTypeIds] = useState([])
  const [selectedDifficulties, setSelectedDifficulties] = useState([])
  const [createOpen, setCreateOpen] = useState(false)

  const handleApplyFilters = (recipients, pieceTypeIds, difficulties) => {
    setSelectedRecipients(recipients)
    setSelectedPieceTypeIds(pieceTypeIds)
    setSelectedDifficulties(difficulties)
  }

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesStatus =
        selectedStatus === 'todos' || project.status === selectedStatus
      const matchesRecipient =
        selectedRecipients.length === 0 ||
        selectedRecipients.includes(project.recipient)
      const matchesPieceType =
        selectedPieceTypeIds.length === 0 ||
        selectedPieceTypeIds.includes(project.pieceType)
      const matchesDifficulty =
        selectedDifficulties.length === 0 ||
        selectedDifficulties.includes(project.difficulty)
      return (
        matchesStatus && matchesRecipient && matchesPieceType && matchesDifficulty
      )
    })
  }, [
    projects,
    selectedStatus,
    selectedRecipients,
    selectedPieceTypeIds,
    selectedDifficulties,
  ])

  return (
    <div className="min-h-screen bg-cream">
      <div className="relative min-h-screen w-full lg:mx-auto lg:max-w-[800px]">
        <div className="px-4 py-8 sm:px-6">
          {isAnonymous && (
            <Link
              to="/registro"
              className="mb-6 flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-cream transition hover:bg-ink/90"
            >
              <span>Crear cuenta para no perder tus proyectos</span>
              <span className="font-medium underline">Crear cuenta</span>
            </Link>
          )}

          <header className="mb-6 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ink">
                Mis proyectos
              </h1>
              <p className="mt-1 text-sm text-ink/60">
                {filteredProjects.length} de {projects.length} proyectos
              </p>
            </div>

            {!isAnonymous && email ? (
              <Link
                to="/cuenta"
                aria-label="Cuenta"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-cobalt font-display text-lg text-cream transition hover:bg-brand-cobalt/90"
              >
                {email[0].toUpperCase()}
              </Link>
            ) : (
              <Link
                to="/cuenta"
                aria-label="Cuenta"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/60 text-ink transition hover:bg-white"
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
                  <circle cx="12" cy="12" r="7" />
                  <path d="M5.5 9c3.2 1 9.8 1 13 0" />
                  <path d="M5 14.5c3.8 1.4 10.2 1.4 14 0" />
                </svg>
              </Link>
            )}
          </header>

          <div className="mb-8">
            <FilterBar
              selectedStatus={selectedStatus}
              onStatusChange={setSelectedStatus}
              selectedRecipients={selectedRecipients}
              selectedPieceTypeIds={selectedPieceTypeIds}
              selectedDifficulties={selectedDifficulties}
              pieceTypes={pieceTypes}
              onAddPieceType={onAddPieceType}
              onRemovePieceType={onRemovePieceType}
              onApplyFilters={handleApplyFilters}
            />
          </div>

          {filteredProjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  pieceTypes={pieceTypes}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-ink/15 py-16 text-center text-ink/50">
              No hay proyectos con estos filtros.
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          aria-label="Crear proyecto"
          className="fixed bottom-6 right-6 flex h-14 w-14 items-center justify-center rounded-full bg-brand-red text-cream shadow-lg shadow-brand-red/30 transition hover:scale-105 hover:bg-brand-red/90 active:scale-95"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-6 w-6"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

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
      />
    </div>
  )
}

export default ProjectsPage
