import { Link } from 'react-router-dom'
import { RECIPIENT_META } from '../data/projects'
import StatusBadge from './StatusBadge'
import ProgressBar from './ProgressBar'

function ProjectCard({ project, pieceTypes }) {
  const pieceTypeLabel = pieceTypes.find(
    (pieceType) => pieceType.id === project.pieceType,
  )?.label
  const recipientLabel = RECIPIENT_META[project.recipient]?.label

  return (
    <Link
      to={`/proyectos/${project.id}`}
      className="block overflow-hidden rounded-2xl border border-ink/10 bg-cream shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      {project.cover ? (
        <img
          src={project.cover}
          alt={project.name}
          className="h-[200px] w-full object-cover"
        />
      ) : (
        <div
          role="img"
          aria-label={project.name}
          className="h-[200px] w-full bg-placeholder"
        />
      )}

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg leading-snug text-ink">
            {project.name}
          </h3>
          <StatusBadge status={project.status} />
        </div>

        {(pieceTypeLabel || recipientLabel) && (
          <div className="flex flex-wrap gap-1.5">
            {pieceTypeLabel && (
              <span className="rounded-full border border-ink/15 bg-ink/10 px-2 py-0.5 text-[11px] font-medium text-ink/80">
                {pieceTypeLabel}
              </span>
            )}
            {recipientLabel && (
              <span className="rounded-full border border-ink/15 bg-ink/10 px-2 py-0.5 text-[11px] font-medium text-ink/80">
                {recipientLabel}
              </span>
            )}
          </div>
        )}

        <ProgressBar value={project.progress} />
      </div>
    </Link>
  )
}

export default ProjectCard
