import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CATEGORY_COLOR_KEYS,
  CATEGORY_COLOR_META,
  getCategoryColor,
  isPermanentCategory,
} from '../data/pieceTypes'
import BottomSheet from '../components/BottomSheet'
import BottomNav from '../components/BottomNav'

// Nombre legible de cada hue — solo se usa aquí y en el bottom sheet de
// color (handoff `06-Ajustes-Categorias`, variante 1A confirmada).
const COLOR_LABELS = {
  tomato: 'Tomate',
  cobalt: 'Cobalto',
  mango: 'Mango',
  pine: 'Pino',
}

function BackIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px]">
      <polyline points="15 5 8 12 15 19" />
    </svg>
  )
}

function ChevronRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-[17px] w-[17px] shrink-0 text-[#B0A99C]">
      <polyline points="9 6 15 12 9 18" />
    </svg>
  )
}

// Punto discontinuo — únicamente para "sin color" en esta pantalla. Se
// distingue a propósito del punto sólido atenuado (`bg-ink/25`) que ya usa
// el resto de la app para el mismo estado, porque aquí el gris ES la
// categoría entera de la fila (toda la fila queda en tono neutro) y hacía
// falta que el punto no se confundiera con un color real muy pálido.
function NoColorDot({ size = 12 }) {
  return (
    <span
      className="shrink-0 rounded-full border border-dashed border-ink/35"
      style={{ height: size, width: size }}
    />
  )
}

// Fila única para de-fábrica y custom: ambas se tocan igual para abrir el
// mismo bottom sheet de color. "Permanente" es la única diferencia visual
// que queda — ya no bloquea el color, solo avisa de que el borrado/
// renombrado sigue sin estar disponible para esa categoría (ver
// isPermanentCategory).
function CategoryRow({ pieceType, permanent, onOpen }) {
  const meta = getCategoryColor(pieceType)
  return (
    <button
      type="button"
      onClick={() => onOpen(pieceType)}
      className="flex w-full items-center gap-3 px-[18px] py-4 text-left transition hover:bg-ink/[0.03]"
    >
      {meta ? <span className={`h-3 w-3 shrink-0 rounded-full ${meta.bg}`} /> : <NoColorDot />}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-journal text-[17px] text-ink">{pieceType.label}</span>
        {permanent && (
          <span className="font-ui text-[10px] font-bold uppercase tracking-[0.1em] text-[#B0A99C]">
            Permanente
          </span>
        )}
      </span>
      <span className="shrink-0 font-ui text-[13px] text-[#8A837A]">
        {meta ? COLOR_LABELS[pieceType.color] : 'Sin color'}
      </span>
      <ChevronRight />
    </button>
  )
}

function ColorSheet({ pieceType, onClose, onSave }) {
  const [selected, setSelected] = useState(pieceType?.color ?? null)

  if (!pieceType) return null

  const handleSave = () => {
    onSave(pieceType.id, selected)
    onClose()
  }

  return (
    <BottomSheet open={Boolean(pieceType)} onClose={onClose} title={`Color de ${pieceType.label}`}>
      <p className="-mt-3 mb-5 font-ui text-[13px] text-[#8A837A]">
        Se verá solo en el filtro y al elegir categoría.
      </p>

      <div className="mb-7 flex justify-between gap-2">
        <button type="button" onClick={() => setSelected(null)} className="flex flex-col items-center gap-2">
          <span
            className={`relative flex h-[52px] w-[52px] items-center justify-center rounded-full border-[1.5px] border-dashed border-ink/35 bg-bone transition ${
              selected === null ? 'ring-2 ring-ink ring-offset-2 ring-offset-bone' : ''
            }`}
          >
            <span className="h-6 w-px rotate-45 bg-ink/40" />
          </span>
          <span className={`font-ui text-[11.5px] ${selected === null ? 'font-bold text-ink' : 'text-[#8A837A]'}`}>
            Ninguno
          </span>
        </button>

        {CATEGORY_COLOR_KEYS.map((key) => {
          const meta = CATEGORY_COLOR_META[key]
          const active = selected === key
          return (
            <button key={key} type="button" onClick={() => setSelected(key)} className="flex flex-col items-center gap-2">
              <span
                className={`h-[52px] w-[52px] rounded-full ${meta.bg} transition ${
                  active ? 'ring-2 ring-ink ring-offset-2 ring-offset-bone' : ''
                }`}
              />
              <span className={`font-ui text-[11.5px] ${active ? 'font-bold text-ink' : 'text-[#8A837A]'}`}>
                {COLOR_LABELS[key]}
              </span>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={handleSave}
        className="flex h-14 w-full items-center justify-center rounded-full bg-lime font-ui text-[15px] font-bold text-ink shadow-[0_8px_22px_rgba(200,240,49,0.4),0_2px_6px_rgba(58,52,46,0.1)] transition active:scale-[0.98]"
      >
        Guardar
      </button>
    </BottomSheet>
  )
}

function CategoriesSettingsPage({ pieceTypes, onUpdatePieceTypeColor }) {
  const navigate = useNavigate()
  const [editingPieceType, setEditingPieceType] = useState(null)

  const fixedTypes = pieceTypes.filter((pt) => isPermanentCategory(pt.label))
  const customTypes = pieceTypes.filter((pt) => !isPermanentCategory(pt.label))

  const handleSaveColor = (id, color) => {
    onUpdatePieceTypeColor(id, color)
  }

  return (
    <div className="brand-v2 flex min-h-screen flex-col bg-bone">
      <div className="flex w-full flex-1 flex-col lg:mx-auto lg:max-w-[440px]">
        <div className="flex items-center gap-3 px-5 pt-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/ajustes')}
            aria-label="Volver a Ajustes"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink/[0.07] text-ink transition hover:bg-ink/[0.12]"
          >
            <BackIcon />
          </button>
          <span className="font-ui text-[13px] font-medium text-[#6F675D]">Ajustes</span>
        </div>

        <div className="flex flex-1 flex-col px-6 pb-8 pt-6 sm:px-8">
          <h1 className="mb-1.5 font-journal text-[31px] font-semibold leading-[1.08] tracking-[-0.01em] text-ink">
            Categorías
          </h1>
          <p className="mb-7 font-ui text-[13.5px] leading-[1.45] text-[#8A837A]">
            El color solo se usa en el filtro y al elegir categoría. En el resto de la app la
            categoría va en texto.
          </p>

          <div className="mb-3 flex items-baseline justify-between gap-2 pl-0.5">
            <span className="font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">
              De fábrica
            </span>
            <span className="font-ui text-[11px] text-[#B0A99C]">toca para dar color</span>
          </div>
          <div className="mb-7 divide-y divide-ink/[0.07] overflow-hidden rounded-[18px] border-[1.5px] border-ink/[0.14] bg-surface">
            {fixedTypes.map((pt) => (
              <CategoryRow key={pt.id} pieceType={pt} permanent onOpen={setEditingPieceType} />
            ))}
          </div>

          <div className="mb-3 flex items-baseline justify-between gap-2 pl-0.5">
            <span className="font-ui text-[11px] font-bold uppercase tracking-[0.12em] text-[#6F675D]">
              Tuyas
            </span>
            <span className="font-ui text-[11px] text-[#B0A99C]">toca para dar color</span>
          </div>
          <div className="divide-y divide-ink/[0.07] overflow-hidden rounded-[18px] border-[1.5px] border-ink/[0.14] bg-surface">
            {customTypes.map((pt) => (
              <CategoryRow key={pt.id} pieceType={pt} onOpen={setEditingPieceType} />
            ))}
          </div>

          <p className="mt-4 font-ui text-[12px] leading-[1.5] text-[#B0A99C]">
            El color es opt-in para cualquier categoría, también las 4 de fábrica: arrancan con
            su color de siempre, pero puedes cambiarlo o quitarlo cuando quieras. Dos categorías
            pueden compartir color.
          </p>
        </div>
      </div>

      <BottomNav active="ajustes" />

      <ColorSheet
        key={editingPieceType?.id ?? 'none'}
        pieceType={editingPieceType}
        onClose={() => setEditingPieceType(null)}
        onSave={handleSaveColor}
      />
    </div>
  )
}

export default CategoriesSettingsPage
