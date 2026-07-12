import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toPng } from 'html-to-image'
import { CRAFT_TYPE_META, STATUS_META } from '../data/projects'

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

function getStats(project, sections, materials, daysWorked) {
  const totalRounds = sections.reduce((sum, s) => sum + s.rounds, 0)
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

  return {
    craftTypeLabel: CRAFT_TYPE_META[project.craftType]?.label ?? '',
    craftTypeAccent: CRAFT_TYPE_META[project.craftType]?.accent ?? 'text-brand-red',
    statusLabel: STATUS_META[project.status]?.label ?? '',
    totalRounds,
    sectionsCount: sections.length,
    materialsCount: materials.length,
    daysInProject,
    daysWorked: daysWorked ?? 0,
    startDateLabel: formatShortDate(startDate),
    endDateLabel: formatShortDate(endDate),
  }
}

function StatBlock({ value, label, dark, valueClassName, className }) {
  return (
    <div
      className={`flex flex-col justify-center rounded-[10px] p-3 ${
        dark ? 'bg-white/[0.06]' : 'border border-black/5 bg-cream'
      } ${className ?? ''}`}
    >
      <div
        className={`text-[22px] font-bold leading-none ${
          valueClassName ?? (dark ? 'text-white' : 'text-ink')
        }`}
      >
        {value}
      </div>
      <div
        className={`mt-1 text-[9px] uppercase tracking-[0.08em] ${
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
        <span className="text-[9px] uppercase tracking-[0.14em] text-white/30">
          Loopie
        </span>
        <span
          className={`text-[9px] font-semibold uppercase tracking-[0.08em] ${stats.craftTypeAccent}`}
        >
          {stats.craftTypeLabel}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <p className="mb-6 font-display text-3xl leading-[1.1] text-white">
          {project.name}
        </p>
        <StatGrid
          className="grid-cols-2 gap-3"
          items={[
            {
              value: `${project.progress}%`,
              label: 'Progreso',
              dark: true,
              valueClassName: 'text-brand-red',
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

      <div className="flex items-end justify-between">
        <div className="text-[10px] text-white/30">
          Iniciado <span className="text-white/60">{stats.startDateLabel}</span>
        </div>
        <div className="text-[10px] text-white/30">{stats.statusLabel}</div>
      </div>
    </div>
  )
}

function TemplateB({ project, stats }) {
  const items = [
    {
      value:
        project.status === 'terminado' ? 'Terminado' : `${project.progress}%`,
      label: project.status === 'terminado' ? 'Estado' : 'Progreso',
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
      <span className="absolute left-5 top-4 z-10 text-[9px] uppercase tracking-[0.14em] text-white/40">
        Loopie
      </span>
      <span className="absolute right-4 top-3.5 z-10 rounded-full bg-brand-red px-2.5 py-1 text-[9px] font-medium text-white">
        {stats.statusLabel}
      </span>
      <div className="relative z-10 px-5 pb-5">
        <p className="mb-3.5 font-display text-xl leading-[1.15] text-white">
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
              <div className="text-xl font-bold leading-none text-white">
                {item.value}
              </div>
              <div className="mt-1 text-[9px] uppercase tracking-[0.06em] text-white/40">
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
  return (
    <div className="flex h-full flex-col overflow-hidden bg-cream">
      <div className="relative h-[35%] shrink-0 bg-placeholder">
        {project.cover && (
          <img
            src={project.cover}
            alt={project.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <span className="absolute bottom-3 left-3 rounded-full bg-brand-red px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.06em] text-white">
          {stats.statusLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-3 pt-3">
        <p className="mb-2 font-display text-[17px] leading-[1.2] text-ink">
          {project.name}
        </p>
        <StatGrid
          className="flex-1 grid-cols-2 gap-1.5"
          items={[
            {
              value:
                project.status === 'terminado'
                  ? 'Terminado'
                  : `${project.progress}%`,
              label: project.status === 'terminado' ? 'Estado' : 'Progreso',
              valueClassName: 'text-brand-red',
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
        <p className="mt-1.5 shrink-0 text-right text-[9px] uppercase tracking-[0.1em] text-ink/30">
          Loopie
        </p>
      </div>
    </div>
  )
}

function TemplateD({ project, stats }) {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-ink p-5">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-brand-red via-brand-yellow to-brand-cobalt" />
      <div>
        <div className="flex items-center justify-between">
          <span className="text-[9px] uppercase tracking-[0.14em] text-white/30">
            Loopie
          </span>
          <span className="text-[9px] font-semibold uppercase tracking-[0.08em] text-brand-yellow">
            ✦ Terminado
          </span>
        </div>
        <p className="mb-5 mt-[18px] font-display text-2xl leading-[1.15] text-white">
          {project.name}
        </p>
        <StatGrid
          className="grid-cols-2 gap-2"
          items={[
            {
              value: stats.totalRounds,
              label: 'Vueltas totales',
              dark: true,
              valueClassName: 'text-brand-yellow',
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
              value: stats.daysWorked,
              label: 'Días trabajados',
              dark: true,
              valueClassName: 'text-brand-yellow',
              alwaysFull: true,
            },
          ]}
        />
      </div>
      <div>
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
            <div className="mt-0.5 text-[11px] text-brand-yellow">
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

function ShareCardModal({ open, onClose, project, sections, materials, daysWorked }) {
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
  const stats = getStats(project, sections, materials, daysWorked)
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-cream">
      <div className="mx-auto w-full lg:max-w-[800px]">
        <div className="px-4 py-6 sm:px-6">
          <div className="mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/60 text-ink transition hover:bg-white"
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
            <h1 className="text-base font-semibold text-ink">
              Compartir proyecto
            </h1>
            <div className="h-9 w-9" />
          </div>

          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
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
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-brand-red text-cream'
                      : 'border border-ink/15 text-ink/70 hover:border-ink/30'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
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
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-brand-red text-cream'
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
            <p className="mb-3 text-center text-sm text-brand-red">{error}</p>
          )}

          <button
            type="button"
            onClick={handleShare}
            disabled={isBusy}
            className="mb-3 w-full rounded-full bg-brand-red py-3 text-sm font-medium text-cream transition hover:bg-brand-red/90 disabled:opacity-50"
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
