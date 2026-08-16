import { Link } from 'react-router-dom'
import { getCategoryColor } from '../data/pieceTypes'
import { formatRelativeTime } from '../lib/formatRelativeTime'
import { STATUS_V2, StatusIcon } from './StatusBadge'

function capitalize(text) {
  return text.length ? text[0].toUpperCase() + text.slice(1) : text
}

// Sombra suave de "Loopie P1 Lista v2": dos capas, más difusa que un
// shadow-sm normal — separa la tarjeta del canvas junto con `bg-surface`.
const CARD_SHADOW =
  'shadow-[0_3px_14px_rgba(58,52,46,0.07),0_1px_2px_rgba(58,52,46,0.04)]'

function ProjectCard({ project, pieceTypes }) {
  const pieceType = pieceTypes.find((pt) => pt.id === project.pieceType)
  const pieceTypeLabel = pieceType?.label
  const categoryColor = getCategoryColor(pieceType)
  const isPaused = project.status === 'pausado'
  const cardClassName = `brand-v2 block rounded-[20px] bg-surface p-[18px] ${CARD_SHADOW} transition hover:-translate-y-0.5 hover:shadow-md`

  if (project.status === 'sin_empezar') {
    return (
      <Link to={`/proyectos/${project.id}`} className={cardClassName}>
        <div className="flex items-center gap-3.5">
          <span
            className={`h-3 w-3 shrink-0 rounded-full ${
              categoryColor ? categoryColor.bg : 'bg-ink/30'
            }`}
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-journal text-[22px] font-semibold leading-snug text-ink">
              {project.name}
            </h3>
            <p className="mt-1 font-ui text-xs tracking-wide text-[#7A736A]">
              {[pieceTypeLabel, 'sin empezar'].filter(Boolean).join(' · ')}
            </p>
          </div>
          <span className="shrink-0 rounded-[10px] border-[1.5px] border-ink/25 px-3.5 py-2 font-ui text-[11px] font-bold uppercase tracking-wide text-ink">
            Empezar
          </span>
        </div>
      </Link>
    )
  }

  const fillClassName = isPaused ? 'bg-lavender' : categoryColor ? categoryColor.bg : 'bg-ink'
  const current = project.currentCount ?? 0
  const timeLabel = formatRelativeTime(project.lastActivityAt)

  // Progreso real = cuenta continua del proyecto / objetivo — `project.progress`
  // es el campo manual antiguo, ya eliminado. Sin target no hay % que
  // calcular: se muestra el conteo en bruto en vez de fabricar un 0% (mismo
  // criterio que P2).
  const hasTarget = Boolean(project.targetCount)
  const pct = hasTarget
    ? Math.min(100, Math.round((current / project.targetCount) * 100))
    : 0

  return (
    <Link to={`/proyectos/${project.id}`} className={cardClassName}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {pieceTypeLabel && (
            <span
              className={`rounded-md px-[9px] py-1 font-ui text-[10px] font-bold uppercase tracking-wide ${
                categoryColor ? categoryColor.tag : 'bg-ink/10 text-ink'
              }`}
            >
              {pieceTypeLabel}
            </span>
          )}
          {isPaused && (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-[9px] py-1 font-ui text-[9.5px] font-bold uppercase tracking-wide ${STATUS_V2.pausado.className}`}
            >
              <StatusIcon icon={STATUS_V2.pausado.icon} className="h-2 w-2" />
              {STATUS_V2.pausado.label}
            </span>
          )}
        </div>
        <span className="shrink-0 font-ui text-2xl font-bold leading-none text-ink">
          {hasTarget ? (
            <>
              {pct}
              <span className="text-[13px] opacity-50">%</span>
            </>
          ) : (
            current
          )}
        </span>
      </div>

      <h3 className="mt-[11px] font-journal text-2xl font-semibold leading-[1.1] text-ink">
        {project.name}
      </h3>

      <div className="mt-3.5 h-[9px] w-full overflow-hidden rounded-[5px] bg-ink/10">
        <div
          className={`h-full rounded-[5px] ${fillClassName}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between font-ui text-xs tracking-wide text-[#7A736A]">
        <span>
          {hasTarget
            ? `${capitalize(project.unitLabel)} ${current}/${project.targetCount}`
            : `${capitalize(project.unitLabel)} ${current}`}
        </span>
        <span>{isPaused ? `pausado ${timeLabel}` : timeLabel}</span>
      </div>
    </Link>
  )
}

export default ProjectCard
