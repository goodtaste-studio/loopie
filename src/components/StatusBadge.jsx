// Fuente única de verdad para "cómo se ve el estado de un proyecto" —
// antes convivían tres sistemas (STATUS_META.badge con tokens de marca ya
// retirados, este STATUS_V2, y un STATUS_CHIP local a ProjectDetailPage);
// ahora ProjectCard y ProjectDetailPage leen los dos de aquí.
//
// Principio de marca: el color satura para categoría, nunca para estado.
// El estado se distingue por icono + texto + intensidad de ink, no por
// tomate/pino/cobalto/mango/lima (esos son solo de categoría y del CTA).
// Lavanda es la única excepción: es el eje reservado a "pausado".
export const STATUS_V2 = {
  sin_empezar: { label: 'Sin empezar', className: 'bg-ink/8 text-ink/40', icon: null },
  en_progreso: { label: 'En progreso', className: 'bg-ink text-bone', icon: 'play' },
  pausado: { label: 'Pausado', className: 'bg-lavender/15 text-lavender-deep', icon: 'pause' },
  terminado: { label: 'Terminado', className: 'bg-ink text-bone', icon: 'check' },
  abandonado: {
    label: 'Abandonado',
    className: 'bg-ink/5 text-ink/40 line-through',
    icon: null,
  },
  // Distinto de "abandonado" (ver Archivar en P2): sin tachado — archivar no
  // es dejarlo a medias, es guardarlo fuera de vista.
  archivado: { label: 'Archivado', className: 'bg-ink/[0.06] text-ink/45', icon: 'archive' },
}

export function StatusIcon({ icon, className }) {
  if (icon === 'play') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
        <path d="M4 2.5v11l9-5.5-9-5.5Z" />
      </svg>
    )
  }
  if (icon === 'pause') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
        <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
        <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
      </svg>
    )
  }
  if (icon === 'check') {
    return (
      <svg
        viewBox="0 0 16 16"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 8.5 6.5 12 13 4.5" />
      </svg>
    )
  }
  if (icon === 'grid') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true">
        <rect x="2" y="2" width="4.5" height="4.5" rx="1" />
        <rect x="9.5" y="2" width="4.5" height="4.5" rx="1" />
        <rect x="2" y="9.5" width="4.5" height="4.5" rx="1" />
        <rect x="9.5" y="9.5" width="4.5" height="4.5" rx="1" />
      </svg>
    )
  }
  if (icon === 'dashed-circle') {
    return (
      <svg
        viewBox="0 0 16 16"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeDasharray="2 2.3"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="6" />
      </svg>
    )
  }
  if (icon === 'archive') {
    return (
      <svg
        viewBox="0 0 16 16"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="2" y="2.7" width="12" height="3.3" rx="1" />
        <path d="M3.3 6v6a1.3 1.3 0 0 0 1.3 1.3h6.7a1.3 1.3 0 0 0 1.3-1.3V6" />
        <path d="M6.7 8.7h2.7" />
      </svg>
    )
  }
  return null
}
