export const STATUS_META = {
  sin_empezar: {
    label: 'Sin empezar',
    badge: 'bg-ink/10 text-ink',
  },
  en_progreso: {
    label: 'En progreso',
    badge: 'bg-brand-red text-cream',
  },
  pausado: {
    label: 'Pausado',
    badge: 'border border-ink/50 text-ink',
  },
  terminado: {
    label: 'Terminado',
    badge: 'bg-brand-yellow text-ink',
  },
  abandonado: {
    label: 'Abandonado',
    badge: 'bg-ink/5 text-ink/40 line-through',
  },
}

export const STATUSES = Object.keys(STATUS_META)

export const RECIPIENT_META = {
  para_mi: { label: 'Para mí' },
  regalo: { label: 'Regalo' },
  encargo: { label: 'Encargo' },
}

export const RECIPIENTS = Object.keys(RECIPIENT_META)

// `accent` distingue visualmente crochet (rojo) de knitting (cobalto)
// en los sitios donde el tipo se muestra como información de solo lectura.
export const CRAFT_TYPE_META = {
  crochet: { label: 'Crochet', accent: 'text-brand-red' },
  knitting: { label: 'Knitting', accent: 'text-brand-cobalt' },
}

export const CRAFT_TYPES = Object.keys(CRAFT_TYPE_META)

export const DIFFICULTY_META = {
  relajado: { label: 'Relajado' },
  concentracion: { label: 'Requiere concentración' },
}

export const DIFFICULTIES = Object.keys(DIFFICULTY_META)
