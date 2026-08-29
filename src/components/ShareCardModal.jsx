import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toPng } from 'html-to-image'
import { CRAFT_TYPE_META } from '../data/projects'
import { getCategoryColorKey } from '../data/pieceTypes'
import { StatusIcon } from './StatusBadge'
import Toast from './Toast'

const TEMPLATES = [
  { id: 'A', label: 'A · Journey' },
  { id: 'B', label: 'B · Overlay' },
  { id: 'C', label: 'C · Minimal' },
  { id: 'D', label: 'D · Terminado' },
]

const FORMATS = [
  { id: 'vertical', label: 'Vertical (Stories)', className: 'aspect-[9/16]' },
  { id: 'square', label: 'Cuadrado (Instagram)', className: 'aspect-square' },
]

// Handoff `design_handoff_p3_tarjetas_compartir`: el acento de cada
// tarjeta es el color de categoría del proyecto, nunca lima (lima queda
// reservada al CTA del modal). `badgeDark` = tratamiento del badge de
// estado sobre fondo tinta (categoría al 16% + texto a color pleno);
// `badgeLight` = sobre foto o sobre claro (categoría a color pleno +
// texto papel). Excepción mango en ambos: nunca llega a contraste ni en
// tinte al 16% ni con texto papel, así que siempre va fondo pleno +
// texto tinta.
const CARD_ACCENT = {
  tomato: {
    text: 'text-tomato',
    bg: 'bg-tomato',
    badgeDark: 'bg-tomato/16 text-tomato',
    badgeLight: 'bg-tomato text-surface',
  },
  cobalt: {
    text: 'text-cobalt',
    bg: 'bg-cobalt',
    badgeDark: 'bg-cobalt/16 text-cobalt',
    badgeLight: 'bg-cobalt text-surface',
  },
  mango: {
    text: 'text-mango',
    bg: 'bg-mango',
    badgeDark: 'bg-mango text-ink',
    badgeLight: 'bg-mango text-ink',
  },
  pine: {
    text: 'text-pine',
    bg: 'bg-pine',
    badgeDark: 'bg-pine/16 text-pine',
    badgeLight: 'bg-pine text-surface',
  },
}
const DEFAULT_ACCENT_KEY = 'tomato'

// Voz propia de las tarjetas compartibles, distinta de STATUS_V2 (que
// gobierna P1/P2/Contador) — "En curso" en vez de "En progreso", más
// natural como texto social. Mismo patrón que STATUS_WORD en
// CounterPage.jsx: cada pantalla puede tener su propia variante de copy
// sobre el mismo dato de estado.
const CARD_STATUS_LABEL = {
  sin_empezar: 'Sin empezar',
  en_progreso: 'En curso',
  pausado: 'Pausado',
  terminado: 'Terminado',
  abandonado: 'Abandonado',
  archivado: 'Archivado',
}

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

// Misma heurística que CounterPage.jsx: unidad es texto libre elegido al
// crear el proyecto, sin plural guardado aparte.
function pluralize(unit) {
  if (!unit) return ''
  return /[aeiouáéíóú]$/i.test(unit) ? `${unit}s` : `${unit}es`
}

function getStats(project, sections, materials, daysWorked) {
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
  const pct = hasTarget
    ? Math.min(100, Math.round((currentCount / project.targetCount) * 100))
    : 0

  return {
    craftTypeLabel: CRAFT_TYPE_META[project.craftType]?.label ?? '',
    statusLabel: CARD_STATUS_LABEL[project.status] ?? '',
    hasTarget,
    pct,
    currentCount,
    targetCount: project.targetCount,
    unitPlural: pluralize(project.unitLabel),
    totalRounds: currentCount,
    sectionsCount: sections.length,
    materialsCount: materials.length,
    daysInProject,
    daysWorked: daysWorked ?? 0,
    startDateLabel: formatShortDate(startDate),
    endDateLabel: formatShortDate(endDate),
  }
}

function ArrowRightIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12h15" />
      <polyline points="14 7 19 12 14 17" />
    </svg>
  )
}

// Patrón diagonal del hueco "sin foto" — mismo tratamiento que la
// referencia (textura, no un gris plano) pero sin el texto de anotación
// "Foto de portada" del archivo de diseño: eso era solo una etiqueta para
// revisar el mockup, no copy de producción.
function CoverPlaceholder() {
  return (
    <div
      className="absolute inset-0 bg-placeholder"
      style={{
        backgroundImage:
          'repeating-linear-gradient(135deg, rgba(58,52,46,0.16) 0 3px, transparent 3px 16px)',
      }}
    />
  )
}

// Fila de stats "terna": flex, cada celda flex-1, filete a la izquierda
// en todas menos la primera VISIBLE (no por índice fijo — si una celda
// cae por estar en 0, la fila se recompone sola, ver regla del sistema
// "Stats en 0"). `tone` decide si el filete/label usan la escala clara
// (sobre tinta) u oscura (sobre papel/hueso).
// Tres tonos: "dark" (texto hueso sobre tinta, A), "photo" (texto papel
// sobre foto, B — filete a /25 en vez de /18) y "light" (texto tinta
// sobre hueso/papel, C/D).
const STAT_ROW_TONE = {
  dark: { border: 'border-bone/18', label: 'text-bone/50', value: 'text-bone' },
  photo: { border: 'border-surface/25', label: 'text-surface/50', value: 'text-surface' },
  light: { border: 'border-ink/16', label: 'text-ink-2', value: 'text-ink' },
}

function StatRow({ cells, tone, valueClass, labelClass, gapClass, className }) {
  const visible = cells.filter((c) => !c.hidden)
  if (visible.length === 0) return null
  const { border: borderClass, label: labelToneClass, value: valueToneClass } = STAT_ROW_TONE[tone]
  return (
    <div className={`flex ${className ?? ''}`}>
      {visible.map((cell, i) => (
        <div
          key={cell.label}
          className={`flex-1 ${i > 0 ? `border-l ${borderClass} ${gapClass}` : ''}`}
        >
          <div className={`font-bold leading-none tracking-[-0.03em] ${valueClass} ${valueToneClass}`}>
            {cell.value}
          </div>
          <div className={`mt-[1.4cqw] font-bold uppercase tracking-[0.16em] ${labelClass} ${labelToneClass}`}>
            {cell.label}
          </div>
        </div>
      ))}
    </div>
  )
}

function TemplateA({ project, stats, accent, categoryLabel, format }) {
  const isSquare = format === 'square'
  const progressCaption = stats.hasTarget
    ? isSquare
      ? `${stats.currentCount} de ${stats.targetCount}`
      : `${stats.currentCount} de ${stats.targetCount} ${stats.unitPlural}`
    : isSquare
      ? `${stats.currentCount}`
      : `${stats.currentCount} ${stats.unitPlural}`

  const terna = [
    { value: stats.totalRounds, label: isSquare ? 'Vueltas' : 'Vueltas', hidden: stats.totalRounds === 0 },
    { value: stats.sectionsCount, label: isSquare ? 'Secc.' : 'Secciones', hidden: stats.sectionsCount === 0 },
    { value: stats.materialsCount, label: isSquare ? 'Mater.' : 'Materiales', hidden: stats.materialsCount === 0 },
  ]

  if (isSquare) {
    return (
      <div className="@container flex h-full w-full flex-col bg-ink p-[6.5%] text-bone">
        <div className="flex items-start justify-between">
          <div className={`text-[2.7cqw] font-bold uppercase tracking-[0.2em] ${accent.text}`}>
            {stats.craftTypeLabel}
          </div>
          <div className="flex items-center gap-[1.8cqw] text-[2.5cqw] uppercase tracking-[0.14em] text-bone/50">
            <span className={`h-[2cqw] w-[2cqw] rounded-full ${accent.bg}`} />
            {categoryLabel}
          </div>
        </div>

        <div className="mt-[3.5cqw] flex items-end justify-between gap-[4cqw]">
          <p className="line-clamp-2 font-journal text-[7.6cqw] font-semibold leading-[1.03] tracking-[-0.015em]">
            {project.name}
          </p>
          <div className="shrink-0 text-right">
            <div className="text-[6.4cqw] font-bold leading-none tracking-[-0.02em]">
              {stats.hasTarget ? stats.pct : stats.currentCount}
              {stats.hasTarget && <span className="text-[3.6cqw] opacity-50">%</span>}
            </div>
            <div className="mt-[1.2cqw] text-[2.2cqw] uppercase tracking-[0.12em] text-bone/50">
              {progressCaption}
            </div>
          </div>
        </div>
        <div className="mt-[3cqw] h-[0.8cqw] overflow-hidden rounded-[1cqw] bg-bone/16">
          <div
            className={`h-full rounded-[1cqw] ${accent.bg}`}
            style={{ width: stats.hasTarget ? `${stats.pct}%` : '0%' }}
          />
        </div>

        <div className="flex-1" />

        <div className="flex items-end gap-[4.5cqw]">
          <div>
            <div className="text-[2.4cqw] font-bold uppercase tracking-[0.16em] text-bone/55">
              Días trabajados
            </div>
            <div className={`mt-[1.2cqw] text-[20cqw] font-bold leading-[0.8] tracking-[-0.045em] ${accent.text}`}>
              {stats.daysWorked}
            </div>
          </div>
          <StatRow
            cells={terna}
            tone="dark"
            valueClass="text-[5.4cqw]"
            labelClass="text-[2.1cqw]"
            gapClass="pl-[3.4cqw]"
            className="flex-1 items-end pb-[1cqw]"
          />
        </div>

        <div className="mt-[4.5cqw] flex items-center justify-between border-t border-bone/18 pt-[3.8cqw]">
          <div className="flex items-center gap-[2.6cqw]">
            <span className="font-ui text-[4.6cqw] font-bold lowercase leading-none tracking-[-0.045em] text-bone/85">
              loopie
            </span>
            <span className="text-[2.2cqw] uppercase tracking-[0.12em] text-bone/40">
              Desde {stats.startDateLabel}
            </span>
          </div>
          <span className={`rounded-[1.4cqw] px-[2.6cqw] py-[1.2cqw] text-[2.2cqw] font-bold uppercase tracking-[0.14em] ${accent.badgeDark}`}>
            {stats.statusLabel}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="@container flex h-full w-full flex-col bg-ink p-[8%] text-bone">
      <div className="flex items-start justify-between">
        <div className={`text-[2.9cqw] font-bold uppercase tracking-[0.2em] ${accent.text}`}>
          {stats.craftTypeLabel}
        </div>
        <div className="flex items-center gap-[2cqw] text-[2.6cqw] uppercase tracking-[0.14em] text-bone/50">
          <span className={`h-[2.2cqw] w-[2.2cqw] rounded-full ${accent.bg}`} />
          {categoryLabel}
        </div>
      </div>

      <p className="mt-[5cqw] line-clamp-2 font-journal text-[9.4cqw] font-semibold leading-[1.03] tracking-[-0.015em]">
        {project.name}
      </p>

      <div className="mt-[6cqw]">
        <div className="mb-[2.4cqw] flex items-baseline justify-between">
          <span className="text-[7cqw] font-bold leading-none tracking-[-0.02em]">
            {stats.hasTarget ? stats.pct : stats.currentCount}
            {stats.hasTarget && <span className="text-[4cqw] opacity-50">%</span>}
          </span>
          <span className="text-[2.6cqw] uppercase tracking-[0.12em] text-bone/50">{progressCaption}</span>
        </div>
        <div className="h-[0.9cqw] overflow-hidden rounded-[1cqw] bg-bone/16">
          <div
            className={`h-full rounded-[1cqw] ${accent.bg}`}
            style={{ width: stats.hasTarget ? `${stats.pct}%` : '0%' }}
          />
        </div>
      </div>

      <div className="flex-1" />

      <div className="mb-[5cqw] rounded-[4cqw] bg-bone/[.055] pb-[5cqw] pl-[5.5cqw] pr-[5.5cqw] pt-[5cqw]">
        <div className="text-[2.6cqw] font-bold uppercase tracking-[0.18em] text-bone/55">Días trabajados</div>
        <div className="mt-[1.5cqw] flex items-end gap-[3cqw]">
          <span className={`text-[26cqw] font-bold leading-[0.8] tracking-[-0.045em] ${accent.text}`}>
            {stats.daysWorked}
          </span>
          <span className="pb-[1.6cqw] font-journal text-[4.4cqw] leading-[1.25] text-bone/80">
            días con las
            <br />
            manos en esto
          </span>
        </div>
      </div>

      <StatRow
        cells={terna}
        tone="dark"
        valueClass="text-[6.4cqw]"
        labelClass="text-[2.4cqw]"
        gapClass="pl-[4cqw]"
        className="border-t border-bone/18 pt-[4.5cqw]"
      />

      <div className="mt-[5.5cqw] flex items-center justify-between">
        <div className="flex items-center gap-[3cqw]">
          <span className="font-ui text-[5cqw] font-bold lowercase leading-none tracking-[-0.045em] text-bone/85">
            loopie
          </span>
          <span className="text-[2.4cqw] uppercase tracking-[0.12em] text-bone/40">
            Desde {stats.startDateLabel}
          </span>
        </div>
        <span className={`rounded-[1.6cqw] px-[2.8cqw] py-[1.4cqw] text-[2.4cqw] font-bold uppercase tracking-[0.14em] ${accent.badgeDark}`}>
          {stats.statusLabel}
        </span>
      </div>
    </div>
  )
}

function TemplateB({ project, stats, accent, craftAndCategory, format }) {
  const isSquare = format === 'square'
  const isFinished = project.status === 'terminado'
  const terna = [
    { value: stats.totalRounds, label: 'Vueltas', hidden: stats.totalRounds === 0 },
    { value: stats.sectionsCount, label: 'Secciones', hidden: stats.sectionsCount === 0 },
  ]

  if (isSquare) {
    return (
      <div className="@container relative flex h-full w-full flex-col justify-end overflow-hidden">
        <span
          className={`absolute left-[5.5cqw] top-[5cqw] z-10 rounded-[1.4cqw] px-[2.8cqw] py-[1.4cqw] text-[2.5cqw] font-bold uppercase tracking-[0.16em] ${accent.badgeLight}`}
        >
          {stats.statusLabel}
        </span>

        <div className="relative px-[6%] pb-[6%] [text-shadow:0_2px_10px_rgba(0,0,0,0.55)]">
          <p className="line-clamp-2 font-journal text-[8.2cqw] font-semibold leading-[1] tracking-[-0.02em] text-surface">
            {project.name}
          </p>
          <div className="mt-[4cqw] flex items-end gap-[3.5cqw]">
            <div>
              <div className={`text-[11cqw] font-bold leading-[0.85] tracking-[-0.04em] ${accent.text}`}>
                {stats.hasTarget ? stats.pct : stats.currentCount}
                {stats.hasTarget && <span className="text-[5cqw]">%</span>}
              </div>
              <div className="mt-[1.6cqw] text-[2.2cqw] font-bold uppercase tracking-[0.14em] text-surface/55">
                {isFinished ? 'Terminado' : 'Completado'}
              </div>
            </div>
            <StatRow
              cells={terna}
              tone="photo"
              valueClass="text-[5.4cqw]"
              labelClass="text-[2.1cqw]"
              gapClass="pl-[3.4cqw]"
              className="flex-1 pb-[0.6cqw]"
            />
          </div>
          <div className="mt-[4.5cqw] flex items-center justify-between border-t border-surface/20 pt-[3.8cqw]">
            <span className="font-ui text-[4.6cqw] font-bold lowercase leading-none tracking-[-0.045em] text-surface/85">
              loopie
            </span>
            <span className="text-[2.2cqw] uppercase tracking-[0.12em] text-surface/45">{craftAndCategory}</span>
          </div>
        </div>
        {stats.hasTarget && (
          <div className="absolute inset-x-0 bottom-0 h-[0.8cqw] bg-surface/18">
            <div className={`h-full ${accent.bg}`} style={{ width: `${stats.pct}%` }} />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="@container relative flex h-full w-full flex-col justify-end overflow-hidden">
      <span
        className={`absolute left-[6cqw] top-[6cqw] z-10 rounded-[1.6cqw] px-[3.2cqw] py-[1.8cqw] text-[2.6cqw] font-bold uppercase tracking-[0.16em] ${accent.badgeLight}`}
      >
        {stats.statusLabel}
      </span>

      <div className="relative px-[7%] pb-[7.5%] [text-shadow:0_2px_10px_rgba(0,0,0,0.55)]">
        <p className="line-clamp-2 font-journal text-[10cqw] font-semibold leading-[1] tracking-[-0.02em] text-surface">
          {project.name}
        </p>
        <div className="mt-[6cqw] flex items-end gap-[4cqw]">
          <div>
            <div className={`text-[13cqw] font-bold leading-[0.85] tracking-[-0.04em] ${accent.text}`}>
              {stats.hasTarget ? stats.pct : stats.currentCount}
              {stats.hasTarget && <span className="text-[6cqw]">%</span>}
            </div>
            <div className="mt-[2cqw] text-[2.4cqw] font-bold uppercase tracking-[0.14em] text-surface/55">
              {isFinished ? 'Terminado' : 'Completado'}
            </div>
          </div>
          <StatRow
            cells={terna}
            tone="photo"
            valueClass="text-[6.2cqw]"
            labelClass="text-[2.4cqw]"
            gapClass="pl-[4cqw]"
            className="flex-1 pb-[0.6cqw]"
          />
        </div>
        <div className="mt-[5.5cqw] flex items-center justify-between border-t border-surface/20 pt-[4.5cqw]">
          <span className="font-ui text-[5cqw] font-bold lowercase leading-none tracking-[-0.045em] text-surface/85">
            loopie
          </span>
          <span className="text-[2.4cqw] uppercase tracking-[0.12em] text-surface/45">{craftAndCategory}</span>
        </div>
      </div>
      {stats.hasTarget && (
        <div className="absolute inset-x-0 bottom-0 h-[0.8cqw] bg-surface/18">
          <div className={`h-full ${accent.bg}`} style={{ width: `${stats.pct}%` }} />
        </div>
      )}
    </div>
  )
}

function TemplateC({ project, stats, accent, craftAndCategory, format }) {
  const isSquare = format === 'square'
  const isFinished = project.status === 'terminado'
  const progressLabel = isFinished ? 'Terminado' : 'Completado'

  if (isSquare) {
    const terna = [
      { value: stats.totalRounds, label: 'Vueltas', hidden: stats.totalRounds === 0 },
      { value: stats.daysWorked, label: 'Días trab.' },
    ]
    return (
      <div className="@container flex h-full w-full flex-col overflow-hidden bg-bone text-ink">
        <div className="relative h-[35%] shrink-0 bg-placeholder">
          {project.cover ? (
            <img src={project.cover} alt={project.name} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <CoverPlaceholder />
          )}
          <span
            className={`absolute bottom-[4cqw] left-[5.5cqw] rounded-[1.4cqw] px-[2.8cqw] py-[1.4cqw] text-[2.5cqw] font-bold uppercase tracking-[0.16em] ${accent.badgeLight}`}
          >
            {stats.statusLabel}
          </span>
        </div>
        <div className="flex flex-1 flex-col px-[6.5%] pb-[6%] pt-[6%]">
          <div className="flex items-start justify-between gap-[4cqw]">
            <p className="line-clamp-2 flex-1 font-journal text-[7.6cqw] font-semibold leading-[1.03] tracking-[-0.015em]">
              {project.name}
            </p>
            <div className="flex shrink-0 items-baseline">
              <span className={`text-[15cqw] font-bold leading-[0.8] tracking-[-0.045em] ${accent.text}`}>
                {stats.hasTarget ? stats.pct : stats.currentCount}
              </span>
              {stats.hasTarget && (
                <span className={`text-[6cqw] font-bold leading-none tracking-[-0.03em] ${accent.text}`}>%</span>
              )}
            </div>
          </div>
          <div className="mt-[4cqw] h-[0.8cqw] overflow-hidden rounded-[1cqw] bg-ink/12">
            {stats.hasTarget && (
              <div className={`h-full rounded-[1cqw] ${accent.bg}`} style={{ width: `${stats.pct}%` }} />
            )}
          </div>
          <div className="flex-1" />
          <div className="flex border-t border-ink/16 pt-[3.8cqw]">
            {terna
              .filter((c) => !c.hidden)
              .map((cell, i) => (
                <div key={cell.label} className={`flex-1 ${i > 0 ? 'border-l border-ink/16 pl-[4cqw]' : ''}`}>
                  <div className="text-[5.6cqw] font-bold leading-none tracking-[-0.03em] text-ink">{cell.value}</div>
                  <div className="mt-[1.2cqw] text-[2.1cqw] font-bold uppercase tracking-[0.14em] text-ink-2">
                    {cell.label}
                  </div>
                </div>
              ))}
            <div className="flex flex-1 items-end justify-end">
              <span className="font-ui text-[4.6cqw] font-bold lowercase leading-none tracking-[-0.045em] text-ink/80">
                loopie
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const terna = [
    { value: stats.totalRounds, label: 'Vueltas', hidden: stats.totalRounds === 0 },
    { value: stats.daysWorked, label: 'Días trabajados' },
  ]

  return (
    <div className="@container flex h-full w-full flex-col overflow-hidden bg-bone text-ink">
      <div className="relative h-[35%] shrink-0 bg-placeholder">
        {project.cover ? (
          <img src={project.cover} alt={project.name} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <CoverPlaceholder />
        )}
        <span
          className={`absolute bottom-[4.5cqw] left-[6cqw] rounded-[1.8cqw] px-[3.2cqw] py-[1.6cqw] text-[2.6cqw] font-bold uppercase tracking-[0.16em] ${accent.badgeLight}`}
        >
          {stats.statusLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-[8%] pb-[7.5%] pt-[8%]">
        <p className="line-clamp-2 font-journal text-[9.4cqw] font-semibold leading-[1.03] tracking-[-0.015em]">
          {project.name}
        </p>

        <div className="flex-1" />

        <div className="flex items-baseline gap-[2cqw]">
          <span className={`text-[24cqw] font-bold leading-[0.8] tracking-[-0.045em] ${accent.text}`}>
            {stats.hasTarget ? stats.pct : stats.currentCount}
          </span>
          {stats.hasTarget && (
            <span className={`text-[8cqw] font-bold leading-none tracking-[-0.03em] ${accent.text}`}>%</span>
          )}
        </div>
        <div className="mt-[2.5cqw] text-[2.6cqw] font-bold uppercase tracking-[0.18em] text-ink-2">
          {progressLabel}
        </div>
        <div className="mt-[4cqw] h-[0.9cqw] overflow-hidden rounded-[1cqw] bg-ink/12">
          {stats.hasTarget && (
            <div className={`h-full rounded-[1cqw] ${accent.bg}`} style={{ width: `${stats.pct}%` }} />
          )}
        </div>

        <StatRow
          cells={terna}
          tone="light"
          valueClass="text-[6.6cqw]"
          labelClass="text-[2.4cqw]"
          gapClass="pl-[4.5cqw]"
          className="mt-[6cqw] border-t border-ink/16 pt-[4.5cqw]"
        />

        <div className="mt-[5.5cqw] flex items-center justify-between">
          <span className="font-ui text-[5cqw] font-bold lowercase leading-none tracking-[-0.045em] text-ink/80">
            loopie
          </span>
          <span className="text-[2.4cqw] uppercase tracking-[0.12em] text-ink-3">
            {craftAndCategory}
          </span>
        </div>
      </div>
    </div>
  )
}

function TemplateD({ project, stats, accent, categoryLabel, format }) {
  const isSquare = format === 'square'
  const terna = [
    { value: stats.totalRounds, label: 'Vueltas', hidden: stats.totalRounds === 0 },
    { value: stats.sectionsCount, label: 'Secciones', hidden: stats.sectionsCount === 0 },
    { value: stats.materialsCount, label: 'Materiales', hidden: stats.materialsCount === 0 },
  ]

  if (isSquare) {
    return (
      <div className="@container relative flex h-full w-full flex-col overflow-hidden bg-surface p-[6.5%] text-ink">
        <div className={`absolute inset-x-0 top-0 h-[1.4cqw] ${accent.bg}`} />
        <div className="mt-[1.2cqw] flex items-start justify-between">
          <span
            className={`inline-flex items-center gap-[1.8cqw] rounded-[1.6cqw] px-[3cqw] py-[1.5cqw] text-[2.5cqw] font-bold uppercase tracking-[0.16em] ${accent.badgeLight}`}
          >
            <StatusIcon icon="check" className="h-[3cqw] w-[3cqw]" />
            Terminado
          </span>
          <span className="text-right text-[2.4cqw] uppercase tracking-[0.14em] text-ink-3">
            {stats.craftTypeLabel} · {categoryLabel}
          </span>
        </div>

        <div className="mt-[3.5cqw] flex items-end justify-between gap-[4cqw]">
          <p className="line-clamp-2 flex-1 font-journal text-[7.6cqw] font-semibold leading-[1.03] tracking-[-0.015em]">
            {project.name}
          </p>
          <div className="shrink-0 text-right">
            <div className="text-[2.2cqw] font-bold uppercase tracking-[0.14em] text-ink-2">Días trabajados</div>
            <div className={`mt-[1cqw] text-[19cqw] font-bold leading-[0.8] tracking-[-0.05em] ${accent.text}`}>
              {stats.daysWorked}
            </div>
            <div className="mt-[1.6cqw] font-journal text-[3.4cqw] leading-[1.2] text-ink-secondary">
              de {stats.daysInProject} en total
            </div>
          </div>
        </div>

        <div className="flex-1" />

        <StatRow
          cells={terna}
          tone="light"
          valueClass="text-[5.6cqw]"
          labelClass="text-[2.1cqw]"
          gapClass="pl-[3.4cqw]"
          className="border-t border-ink/16 pt-[3.8cqw]"
        />

        <div className="mt-[4cqw] flex items-center justify-between">
          <span className="font-ui text-[4.6cqw] font-bold lowercase leading-none tracking-[-0.045em] text-ink/80">
            loopie
          </span>
          <span className="flex items-center gap-[1.8cqw] text-[2.3cqw] uppercase tracking-[0.12em] text-ink-2">
            {stats.startDateLabel}
            <ArrowRightIcon className={`h-[3cqw] w-[3cqw] ${accent.text}`} />
            {stats.endDateLabel}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="@container relative flex h-full w-full flex-col overflow-hidden bg-surface p-[8%] text-ink">
      <div className={`absolute inset-x-0 top-0 h-[1.6cqw] ${accent.bg}`} />
      <div className="mt-[1.5cqw] flex items-start justify-between">
        <span
          className={`inline-flex items-center gap-[2cqw] rounded-[1.8cqw] px-[3.4cqw] py-[1.7cqw] text-[2.7cqw] font-bold uppercase tracking-[0.16em] ${accent.badgeLight}`}
        >
          <StatusIcon icon="check" className="h-[3.4cqw] w-[3.4cqw]" />
          Terminado
        </span>
        <div className="flex flex-col items-end text-[2.6cqw] uppercase tracking-[0.14em] text-ink-3">
          <span>{stats.craftTypeLabel}</span>
          <span>{categoryLabel}</span>
        </div>
      </div>

      <p className="mt-[5.5cqw] line-clamp-2 font-journal text-[9.4cqw] font-semibold leading-[1.03] tracking-[-0.015em]">
        {project.name}
      </p>

      <div className="flex-1" />

      <div>
        <div className="text-[2.6cqw] font-bold uppercase tracking-[0.18em] text-ink-2">Días trabajados</div>
        <div className={`mt-[1cqw] text-[36cqw] font-bold leading-[0.78] tracking-[-0.05em] ${accent.text}`}>
          {stats.daysWorked}
        </div>
        <p className="mt-[2.5cqw] font-journal text-[4.6cqw] leading-[1.3] text-ink-secondary">
          de {stats.daysInProject} días desde que
          <br />
          lo empecé
        </p>
      </div>

      <StatRow
        cells={terna}
        tone="light"
        valueClass="text-[6.6cqw]"
        labelClass="text-[2.4cqw]"
        gapClass="pl-[4cqw]"
        className="mt-[6cqw] border-t border-ink/16 pt-[4.5cqw]"
      />

      <div className="mt-[5.5cqw] flex items-center justify-between">
        <span className="font-ui text-[5cqw] font-bold lowercase leading-none tracking-[-0.045em] text-ink/80">
          loopie
        </span>
        <span className="flex items-center gap-[2cqw] text-[2.5cqw] uppercase tracking-[0.12em] text-ink-2">
          {stats.startDateLabel}
          <ArrowRightIcon className={`h-[3.4cqw] w-[3.4cqw] ${accent.text}`} />
          {stats.endDateLabel}
        </span>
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
  const [toast, setToast] = useState(null)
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
  const categoryLabel = projectPieceType?.label ?? ''
  const accentKey = getCategoryColorKey(projectPieceType) || DEFAULT_ACCENT_KEY
  const accent = CARD_ACCENT[accentKey]
  const stats = getStats(project, sections, materials, daysWorked)
  const craftAndCategory = [stats.craftTypeLabel, categoryLabel].filter(Boolean).join(' · ')
  const TemplateComponent = TEMPLATE_COMPONENTS[activeTemplateId]
  // B ya no depende de la foto de portada del proyecto — exporta sobre
  // transparente para que la usuaria la superponga a su propia foto o
  // vídeo al compartir (más libertad creativa que fijar la portada
  // guardada). C sigue usando esa portada como franja fija.
  const needsCoverPhoto = activeTemplateId === 'C' && !project.cover

  // Exporta siempre al master 1080px de ancho (handoff: "el mismo
  // componente a 1080px; cqw hace el resto") calculando el pixelRatio
  // necesario a partir del ancho real en pantalla de la tarjeta, en vez
  // de un factor fijo — así el master sale a 1080×1920 / 1080×1080 sin
  // depender del breakpoint del modal.
  //
  // El radio de esquina y la sombra del preview son solo para verse bien
  // DENTRO del modal — el archivo final va a sangre, sin transparencia en
  // las esquinas, listo para subir a Stories/Instagram (si se exportara
  // el nodo tal cual, `overflow-hidden` + `border-radius` recortarían las
  // esquinas y toPng las dejaría transparentes). Para no tocar ni hacer
  // parpadear el preview en pantalla, se captura un CLON fuera de vista
  // con el radio y la sombra anulados, nunca el nodo real.
  const generateImage = async () => {
    if (!cardRef.current) return null
    const el = cardRef.current
    const onScreenWidth = el.offsetWidth || 320
    const pixelRatio = 1080 / onScreenWidth

    // Capturar un clon insertado aparte (fuera de pantalla, oculto con
    // opacity, lo que sea) hace que toPng se quede colgado sin resolver
    // nunca — no está claro por qué, pero es reproducible. Así que en vez
    // de clonar, se anula el radio/sombra del nodo REAL un instante justo
    // antes de capturar y se restaura en el finally — el archivo exportado
    // sale a sangre sin tocar el radio redondeado del preview en pantalla.
    const prevBorderRadius = el.style.borderRadius
    const prevBoxShadow = el.style.boxShadow
    el.style.borderRadius = '0px'
    el.style.boxShadow = 'none'

    try {
      return await Promise.race([
        toPng(el, { pixelRatio, cacheBust: true }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('image-generation-timeout')), 15000),
        ),
      ])
    } finally {
      el.style.borderRadius = prevBorderRadius
      el.style.boxShadow = prevBoxShadow
    }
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
      setToast({ icon: 'check', message: 'Imagen descargada' })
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
        setToast({ icon: 'check', message: 'Imagen compartida' })
      } else if (navigator.share) {
        await navigator.share({
          title: project.name,
          text: shareData.text,
          url: window.location.href,
        })
        setToast({ icon: 'check', message: 'Imagen compartida' })
      } else {
        // Sin Web Share API (típico en desktop): cae en la misma descarga
        // que "Descargar imagen" — reutiliza su propio Toast ("Imagen
        // descargada"), no hace falta uno propio aquí.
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
              <TemplateComponent
                project={project}
                stats={stats}
                accent={accent}
                categoryLabel={categoryLabel}
                craftAndCategory={craftAndCategory}
                format={format}
              />
            </div>
          </div>

          {needsCoverPhoto && (
            <p className="mb-4 text-center font-ui text-xs leading-[1.5] text-ink/50">
              Esta plantilla usa la foto de portada del proyecto — sin foto,
              sale con este relleno neutro. Añádela desde{' '}
              <b className="font-bold text-ink/70">Editar proyecto</b> y
              vuelve a intentarlo.
            </p>
          )}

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

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>,
    document.body,
  )
}

export default ShareCardModal
