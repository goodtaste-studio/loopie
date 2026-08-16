// "hace 5 min" / "hace 2 h" / "ayer" / "hace 4 días" / "hace 3 sem" / fecha
// corta más allá de eso. `isoString` es un timestamp de Supabase (UTC).
export function formatRelativeTime(isoString) {
  if (!isoString) return ''
  const then = new Date(isoString)
  const diffMs = Date.now() - then.getTime()
  const minutes = Math.floor(diffMs / 60000)

  if (minutes < 1) return 'ahora'
  if (minutes < 60) return `hace ${minutes} min`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `hace ${hours} h`

  const days = Math.floor(hours / 24)
  if (days === 1) return 'ayer'
  if (days < 7) return `hace ${days} días`

  const weeks = Math.floor(days / 7)
  if (weeks < 5) return `hace ${weeks} sem`

  return then.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}
