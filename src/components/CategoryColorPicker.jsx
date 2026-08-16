import { CATEGORY_COLOR_KEYS, CATEGORY_COLOR_META } from '../data/pieceTypes'

// Selector limitado a los 4 colores de categoría (tomate, cobalto, mango,
// pino) para categorías custom — nunca input de color libre/hex, y nunca
// lima/lavanda/tinta/hueso: esos están reservados a otros roles (CTA único,
// estado "pausado", texto/base). `value` es una de CATEGORY_COLOR_KEYS o
// null (tratamiento neutro). Tocar el color activo lo quita y vuelve a
// neutro.
function CategoryColorPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-ink/10 bg-bone p-3">
      {CATEGORY_COLOR_KEYS.map((key) => {
        const meta = CATEGORY_COLOR_META[key]
        const active = value === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(active ? null : key)}
            aria-label={`Color ${key}`}
            aria-pressed={active}
            className={`h-8 w-8 shrink-0 rounded-full transition ${meta.bg} ${
              active ? 'ring-2 ring-ink ring-offset-2 ring-offset-bone' : ''
            }`}
          />
        )
      })}
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="ml-1 font-ui text-[11px] font-bold uppercase tracking-wide text-ink/40 underline transition hover:text-ink/60"
        >
          Quitar color
        </button>
      )}
    </div>
  )
}

export default CategoryColorPicker
