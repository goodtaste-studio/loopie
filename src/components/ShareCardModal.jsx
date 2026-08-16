import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toPng } from 'html-to-image'
import { CRAFT_TYPE_META } from '../data/projects'
import { getCategoryColor } from '../data/pieceTypes'
import { STATUS_V2, StatusIcon } from './StatusBadge'

const TEMPLATES = [
  { id: 'A', label: 'A · Journey' },
  { id: 'B', label: 'B · Foto' },
  { id: 'C', label: 'C · Minimal' },
  { id: 'D', label: 'D · Terminado' },
]

const FORMATS = [
  { id: 'vertical', label: 'Vertical (Stories)', className: 'aspect-[9/16]' },
  { id: 'square', label: 'Cuadrado (Instagram)', className: 'aspect-square' },
]

function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
}

function formatShortDate(date) {
  if (!date) return ''
  return date
    .toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
    .replace('.', '')
}

function getStats(project, sections, materials, daysWorked, categoryColor) {
  const startDate = project.createdAt
    ? new Date(`${project.createdAt}T00:00:00`)
    : null
  const endDate = project.finishedAt
    ? new Date(`${project.finishedAt}T00:00:00`)
    : null
  const daysInProject = startDate
    ? Math.max(
        0,
        Math.round(((endDate ?? new Date()) - startDate) / 86400000),
      )
    : 0

  // Progreso real = cuenta continua del proyecto (Contador · P3) / objetivo
  // — no `project.progress` (campo manual antiguo, ya eliminado). Sin
  // target no hay % que calcular: se muestra el conteo en bruto en vez de
  // fabricar un 0% (mismo criterio que P1 y P2). `totalRounds` es el mismo
  // número: bajo el modelo de checkpoints la cuenta nunca se reinicia al
  // guardar una sección, así que "vueltas totales" y "conteo actual" son
  // el mismo dato.
  const currentCount = project.currentCount ?? 0
  const hasTarget = Boolean(project.targetCount)
  const progressLabel = hasTarget
    ? `${Math.min(100, Math.round((currentCount / project.targetCount) * 100))}%`
    : `${currentCount}`

  return {
    craftTypeLabel: CRAFT_TYPE_META[project.craftType]?.label ?? '',
    // Dato "protagonista" de cada plantilla (regla 2 de design-tokens.css):
    // color de categoría si el tipo de pieza tiene uno asignado, si no lima.
    heroAccent: categoryColor?.hueText ?? 'text-lime',
    statusLabel: STATUS_V2[project.status]?.label ?? '',
    progressLabel,
    totalRounds: currentCount,
    sectionsCount: sections.length,
    materialsCount: materials.length,
    daysInProject,
    daysWorked: daysWorked ?? 0,
    startDateLabel: formatShortDate(startDate),
    endDateLabel: formatShortDate(endDate),
  }
}

function StatBlock({ value, label, dark, valueClassName, className, icon }) {
  return (
    <div
      className={`flex flex-col justify-center rounded-[10px] p-3 ${
        dark ? 'bg-white/[0.06]' : 'border border-ink/10 bg-white'
      } ${className ?? ''}`}
    >
      <div
        className={`flex items-center gap-1.5 text-[22px] font-bold leading-none ${
          valueClassName ?? (dark ? 'text-white' : 'text-ink')
        }`}
      >
        {icon && <StatusIcon icon={icon} className="h-[18px] w-[18px]" />}
        {value}
      </div>
      <div
        className={`mt-1 font-ui text-[9px] font-bold uppercase tracking-[0.08em] ${
          dark ? 'text-white/35' : 'text-ink/40'
        }`}
      >
        {label}
      </div>
    </div>
  )
}

// Renderiza una grid de StatBlock, omitiendo los que tengan `hidden` (p. ej.
// stats en 0 que no aportan nada). Los ítems `alwaysFull` van siempre en su
// propia fila a ancho completo; el resto se auto-balancea en pares de 2
// columnas, y si sobra uno impar, ese último ocupa la fila entera.
function StatGrid({ items, className = 'grid-cols-2 gap-2.5' }) {
  const regular = items.filter((item) => !item.hidden && !item.alwaysFull)
  const full = items.filter((item) => !item.hidden && item.alwaysFull)
  const lastRegularOdd = regular.length % 2 === 1

  return (
    <div className={`grid ${className}`}>
      {regular.map((item, i) => (
        <StatBlock
          key={item.label}
          value={item.value}
          label={item.label}
          dark={item.dark}
          valueClassName={item.valueClassName}
          icon={item.icon}
          className={
            i === regular.length - 1 && lastRegularOdd ? 'col-span-2' : undefined
          }
        />
      ))}
      {full.map((item) => (
        <StatBlock
          key={item.label}
          value={item.value}
          label={item.label}
          dark={item.dark}
          valueClassName={item.valueClassName}
          icon={item.icon}
          className="col-span-2"
        />
      ))}
    </div>
  )
}

function TemplateA({ project, stats }) {
  return (
    <div className="flex h-full flex-col bg-ink p-5">
      <div className="flex items-center justify-between">
        <span className="font-signature text-[11px] normal-case tracking-tight text-white/40">
          loopie
        </span>
        <span className="font-ui text-[9px] font-bold uppercase tracking-[0.08em] text-white/40">
          {stats.craftTypeLabel}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <p className="mb-6 font-journal text-3xl font-semibold leading-[1.1] text-white">
          {project.name}
        </p>
        <StatGrid
          className="grid-cols-2 gap-3"
          items={[
            {
              value: stats.progressLabel,
              label: 'Progreso',
              dark: true,
              valueClassName: stats.heroAccent,
            },
            {
              value: stats.sectionsCount,
              label: 'Secciones',
              dark: true,
              hidden: stats.sectionsCount === 0,
            },
            {
              value: stats.totalRounds,
              label: 'Vueltas totales',
              dark: true,
              hidden: stats.totalRounds === 0,
            },
            {
              value: stats.materialsCount,
              label: 'Materiales',
              dark: true,
              hidden: stats.materialsCount === 0,
            },
            {
              value: stats.daysWorked,
              label: 'Días trabajados',
              dark: true,
              alwaysFull: true,
            },
          ]}
        />
      </div>

      <div className="flex items-end justify-between font-ui">
        <div className="text-[10px] text-white/30">
          Iniciado <span className="text-white/60">{stats.startDateLabel}</span>
        </div>
        <div className="text-[10px] text-white/30">{stats.statusLabel}</div>
      </div>
    </div>
  )
}

function TemplateB({ project, stats }) {
  const isFinished = project.status === 'terminado'
  const items = [
    {
      value: isFinished ? 'Terminado' : stats.progressLabel,
      label: isFinished ? 'Estado' : 'Progreso',
      // Estado = tratamiento neutro (icono + blanco, la versión sobre foto
      // de ink/lavanda), nunca color de categoría ni lima. El dato numérico
      // (progreso) sí puede tomar el color de categoría / lima.
      valueClassName: isFinished ? 'text-white' : stats.heroAccent,
      icon: isFinished ? 'check' : undefined,
    },
    { value: stats.totalRounds, label: 'Vueltas', hidden: stats.totalRounds === 0 },
    {
      value: stats.sectionsCount,
      label: 'Secciones',
      hidden: stats.sectionsCount === 0,
    },
  ].filter((item) => !item.hidden)

  return (
    <div className="relative flex h-full flex-col justify-end overflow-hidden bg-[#3a3835]">
      {project.cover ? (
        <img
          src={project.cover}
          alt={project.name}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-placeholder" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <span className="absolute left-5 top-4 z-10 font-signature text-[11px] normal-case tracking-tight text-white/50">
        loopie
      </span>
      <span className="absolute right-4 top-3.5 z-10 rounded-full bg-black/40 px-2.5 py-1 font-ui text-[9px] font-bold text-white">
        {stats.statusLabel}
      </span>
      <div className="relative z-10 px-5 pb-5">
        <p className="mb-3.5 font-journal text-xl font-semibold leading-[1.15] text-white">
          {project.name}
        </p>
        <div className="flex">
          {items.map((item, i) => (
            <div
              key={item.label}
              className={`flex-1 ${
                i < items.length - 1 ? 'mr-3 border-r border-white/15 pr-3' : ''
              }`}
            >
              <div
                className={`flex items-center gap-1 text-xl font-bold leading-none ${item.valueClassName ?? 'text-white'}`}
              >
                {item.icon && <StatusIcon icon={item.icon} className="h-4 w-4" />}
                {item.value}
              </div>
              <div className="mt-1 font-ui text-[9px] font-bold uppercase tracking-[0.06em] text-white/40">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function TemplateC({ project, stats }) {
  const isFinished = project.status === 'terminado'
  return (
    <div className="flex h-full flex-col overflow-hidden bg-bone">
      <div className="relative h-[35%] shrink-0 bg-placeholder">
        {project.cover && (
          <img
            src={project.cover}
            alt={project.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-black/40 px-2.5 py-1 font-ui text-[9px] font-bold uppercase tracking-[0.06em] text-white">
          {stats.statusLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-3 pt-3">
        <p className="mb-2 font-journal text-[17px] font-semibold leading-[1.2] text-ink">
          {project.name}
        </p>
        <StatGrid
          className="flex-1 grid-cols-2 gap-1.5"
          items={[
            {
              value: isFinished ? 'Terminado' : stats.progressLabel,
              label: isFinished ? 'Estado' : 'Progreso',
              // Estado = tratamiento neutro (icono + ink), nunca color de
              // categoría ni lima. El progreso numérico sí puede tomarlo.
              valueClassName: isFinished ? 'text-ink' : stats.heroAccent,
              icon: isFinished ? 'check' : undefined,
            },
            {
              value: stats.totalRounds,
              label: 'Vueltas',
              hidden: stats.totalRounds === 0,
            },
            {
              value: stats.sectionsCount,
              label: 'Secciones',
              hidden: stats.sectionsCount === 0,
            },
            { value: stats.daysWorked, label: 'Días trabajados' },
          ]}
        />
        <p className="mt-1.5 shrink-0 text-right font-signature text-[11px] normal-case tracking-tight text-ink/30">
          loopie
        </p>
      </div>
    </div>
  )
}

function TemplateD({ project, stats }) {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-ink p-5">
      {/* Barra neutra: esta plantilla solo aparece cuando status=terminado,
          pero esa condición no le da derecho a un color de categoría ni a
          lima — el estado se marca con icono + neutro, igual que StatusBadge. */}
      <div className="absolute inset-x-0 top-0 h-[3px] bg-white/15" />
      <div>
        <div className="flex items-center justify-between">
          <span className="font-signature text-[11px] normal-case tracking-tight text-white/40">
            loopie
          </span>
          <span className="inline-flex items-center gap-1 font-ui text-[9px] font-bold uppercase tracking-[0.08em] text-white/60">
            <StatusIcon icon="check" className="h-3 w-3" />
            Terminado
          </span>
        </div>
        <p className="mb-5 mt-[18px] font-journal text-2xl font-semibold leading-[1.15] text-white">
          {project.name}
        </p>
        <StatGrid
          className="grid-cols-2 gap-2"
          items={[
            {
              value: stats.totalRounds,
              label: 'Vueltas totales',
              dark: true,
              hidden: stats.totalRounds === 0,
            },
            {
              value: stats.sectionsCount,
              label: 'Secciones',
              dark: true,
              hidden: stats.sectionsCount === 0,
            },
            {
              value: `${stats.daysInProject}d`,
              label: 'Días de proyecto',
              dark: true,
            },
            {
              value: stats.materialsCount,
              label: 'Materiales',
              dark: true,
              hidden: stats.materialsCount === 0,
            },
            {
              // Único dato "protagonista" de esta plantilla (numérico, no
              // estado): puede tomar color de categoría o lima.
              value: stats.daysWorked,
              label: 'Días trabajados',
              dark: true,
              valueClassName: stats.heroAccent,
              alwaysFull: true,
            },
          ]}
        />
      </div>
      <div className="font-ui">
        <div className="mb-3 h-px bg-white/10" />
        <div className="flex justify-between">
          <div>
            <div className="text-[9px] uppercase tracking-[0.07em] text-white/30">
              Iniciado
            </div>
            <div className="mt-0.5 text-[11px] text-white/60">
              {stats.startDateLabel}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[9px] uppercase tracking-[0.07em] text-white/30">
              Terminado
            </div>
            <div className="mt-0.5 text-[11px] text-white/60">
              {stats.endDateLabel}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const TEMPLATE_COMPONENTS = {
  A: TemplateA,
  B: TemplateB,
  C: TemplateC,
  D: TemplateD,
}

function ShareCardModal({
  open,
  onClose,
  project,
  sections,
  materials,
  daysWorked,
  pieceTypes = [],
}) {
  const [template, setTemplate] = useState('A')
  const [format, setFormat] = useState('vertical')
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState(null)
  const cardRef = useRef(null)

  if (!open) return null

  const availableTemplates = TEMPLATES.filter(
    (t) => t.id !== 'D' || project.status === 'terminado',
  )
  const activeTemplateId = availableTemplates.some((t) => t.id === template)
    ? template
    : 'A'
  const activeFormat = FORMATS.find((f) => f.id === format)
  const projectPieceType = pieceTypes.find((pt) => pt.id === project.pieceType)
  const categoryColor = getCategoryColor(projectPieceType)
  const stats = getStats(project, sections, materials, daysWorked, categoryColor)
  const TemplateComponent = TEMPLATE_COMPONENTS[activeTemplateId]

  const generateImage = async () => {
    if (!cardRef.current) return null
    return Promise.race([
      toPng(cardRef.current, { pixelRatio: 2, cacheBust: true }),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('image-generation-timeout')), 15000),
      ),
    ])
  }

  const handleDownload = async () => {
    setIsBusy(true)
    setError(null)
    try {
      const dataUrl = await generateImage()
      if (!dataUrl) return
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = `${slugify(project.name) || 'proyecto'}.png`
      link.click()
    } catch {
      setError('No se pudo generar la imagen. Intenta de nuevo.')
    } finally {
      setIsBusy(false)
    }
  }

  const handleShare = async () => {
    setIsBusy(true)
    setError(null)
    try {
      const dataUrl = await generateImage()
      if (!dataUrl) return
      const blob = await (await fetch(dataUrl)).blob()
      const file = new File(
        [blob],
        `${slugify(project.name) || 'proyecto'}.png`,
        { type: 'image/png' },
      )
      const shareData = {
        files: [file],
        title: project.name,
        text: `Estoy tejiendo: ${project.name}`,
      }

      if (navigator.canShare?.(shareData)) {
        await navigator.share(shareData)
      } else if (navigator.share) {
        await navigator.share({
          title: project.name,
          text: shareData.text,
          url: window.location.href,
        })
      } else {
        await handleDownload()
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError('No se pudo generar la imagen. Intenta de nuevo.')
      }
    } finally {
      setIsBusy(false)
    }
  }

  return createPortal(
    <div className="brand-v2 fixed inset-0 z-50 overflow-y-auto bg-bone">
      <div className="mx-auto w-full lg:max-w-[800px]">
        <div className="px-4 py-6 sm:px-6">
          <div className="mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-ink/5 text-ink transition hover:bg-ink/10"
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
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
            <h1 className="font-ui text-base font-bold text-ink">
              Compartir proyecto
            </h1>
            <div className="h-9 w-9" />
          </div>

          <p className="mb-2 font-ui text-xs font-bold uppercase tracking-wide text-ink/50">
            Plantilla
          </p>
          <div className="mb-5 flex flex-wrap gap-2">
            {availableTemplates.map((option) => {
              const active = activeTemplateId === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setTemplate(option.id)}
                  className={`rounded-full px-3.5 py-1.5 font-ui text-sm font-bold transition ${
                    active
                      ? 'bg-ink text-bone'
                      : 'border border-ink/15 text-ink/70 hover:border-ink/30'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          <p className="mb-2 font-ui text-xs font-bold uppercase tracking-wide text-ink/50">
            Formato
          </p>
          <div className="mb-6 flex gap-2">
            {FORMATS.map((option) => {
              const active = format === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFormat(option.id)}
                  className={`rounded-full px-3.5 py-1.5 font-ui text-sm font-bold transition ${
                    active
                      ? 'bg-ink text-bone'
                      : 'border border-ink/15 text-ink/70 hover:border-ink/30'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          <div className="mb-6 flex justify-center">
            <div
              ref={cardRef}
              className={`w-full max-w-[320px] overflow-hidden rounded-[20px] shadow-lg ${activeFormat.className}`}
            >
              <TemplateComponent project={project} stats={stats} />
            </div>
          </div>

          {error && (
            <p className="mb-3 text-center text-sm text-danger">{error}</p>
          )}

          <button
            type="button"
            onClick={handleShare}
            disabled={isBusy}
            className="mb-3 w-full rounded-full bg-lime py-3 text-sm font-bold text-ink transition active:scale-[0.98] disabled:opacity-50"
          >
            {isBusy ? 'Generando...' : 'Compartir'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isBusy}
            className="w-full rounded-full border border-ink/15 py-3 text-sm font-medium text-ink transition hover:border-ink/30 disabled:opacity-50"
          >
            Descargar imagen
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default ShareCardModal
