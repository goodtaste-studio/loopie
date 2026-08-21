// Pill seleccionable (handoff `design_handoff_crear_diario_materiales`).
// Dos variantes:
// - `tone="neutral"` (default): tinta sobre papel/hueso, sin color por
//   tipo — usada por el selector de Tipo de material (Hilo/Lana, Agujas,
//   Ganchillo, Tijeras, Marcadores, Otro). Decisión explícita: no inventar
//   una paleta de color por tipo, mismo tratamiento que un chip de estado.
// - `tone="category"`: admite un `color` (ver getCategoryColor) para
//   chips que sí llevan el color de categoría — no la usa hoy ninguna
//   pantalla de este handoff, pero el propio README pide dejarla lista.
function Chip({ active, onClick, children, tone = 'neutral', color = null }) {
  const activeClassName =
    tone === 'category' && color ? color.tag : 'bg-ink text-bone'
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-[38px] shrink-0 items-center whitespace-nowrap rounded-full px-4 font-ui text-xs font-bold transition ${
        active ? activeClassName : 'border-[1.5px] border-ink/[0.22] text-ink/70'
      }`}
    >
      {children}
    </button>
  )
}

export default Chip
