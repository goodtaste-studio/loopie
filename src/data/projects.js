export const RECIPIENT_META = {
  para_mi: { label: 'Para mí' },
  regalo: { label: 'Regalo' },
  encargo: { label: 'Encargo' },
}

export const RECIPIENTS = Object.keys(RECIPIENT_META)

export const CRAFT_TYPE_META = {
  crochet: { label: 'Crochet' },
  knitting: { label: 'Knitting' },
}

export const CRAFT_TYPES = Object.keys(CRAFT_TYPE_META)

export const DIFFICULTY_META = {
  relajado: { label: 'Relajado' },
  concentracion: { label: 'Requiere concentración' },
}

export const DIFFICULTIES = Object.keys(DIFFICULTY_META)

// Predicado de filtrado compartido entre ProjectsPage (lista aplicada) y
// FilterPanel (conteo en vivo de la selección pendiente, antes de aplicar)
// — una sola definición evita que ambos lugares diverjan silenciosamente.
// `status`/`craftType` son single-select ('todos'/'todas' = sin filtrar,
// igual convención que el resto del código); los demás son multi-select
// (array vacío = sin filtrar).
// "archivado" es la única excepción a "todos": un proyecto archivado se
// guardó fuera de vista a propósito, así que "Todos" no lo incluye por
// defecto — solo aparece cuando se elige explícitamente el filtro
// "Archivados". Mantiene coherente el contador "X de Y proyectos" con lo
// que la sección realmente muestra (antes divergían: "todos" contaba los
// archivados pero ninguna sección los renderizaba).
export function projectMatchesFilters(project, filters) {
  const { status, craftType, recipients, pieceTypeIds, difficulties } = filters
  const matchesStatus =
    status === 'archivado'
      ? project.status === 'archivado'
      : (!status || status === 'todos')
        ? project.status !== 'archivado'
        : project.status === status
  const matchesCraftType =
    !craftType || craftType === 'todas' || project.craftType === craftType
  const matchesRecipient =
    !recipients?.length || recipients.includes(project.recipient)
  const matchesPieceType =
    !pieceTypeIds?.length || pieceTypeIds.includes(project.pieceType)
  const matchesDifficulty =
    !difficulties?.length || difficulties.includes(project.difficulty)
  return (
    matchesStatus &&
    matchesCraftType &&
    matchesRecipient &&
    matchesPieceType &&
    matchesDifficulty
  )
}
