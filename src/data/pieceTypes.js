// Nombres sembrados en `custom_categories` la primera vez que un usuario
// nuevo entra a la app (ver src/hooks/usePieceTypes.js). A partir de ahí
// viven enteramente en Supabase, sin distinción entre "por defecto" y
// "personalizada": la usuaria puede eliminar cualquiera. Las primeras 4
// son las categorías de fábrica reales (ver CATEGORY_COLOR_BY_NAME);
// Manta/Amigurumi son custom desde el principio.
export const DEFAULT_PIECE_TYPE_NAMES = [
  'Jersey',
  'Top/cardigan',
  'Bolso',
  'Accesorio',
  'Manta',
  'Amigurumi',
]

// Las 4 categorías de fábrica reales — el nombre que ve y elige la usuaria
// coincide con la clave de color. Ya no es un color fijo/no editable (ver
// decisión "Categorías de fábrica pasan a color editable"): esto es solo
// el valor con el que se siembra `color` la primera vez que una categoría
// de fábrica se crea para una usuaria (ver seedDefaults en
// usePieceTypes.js) y la migración de backfill que le dio este mismo
// valor a las filas ya existentes. A partir de ahí, `color` en la fila de
// Supabase manda igual que en cualquier categoría custom — ver
// getCategoryColor. El mapa también sirve para saber qué categorías son
// permanentes (no se pueden borrar/renombrar) — ver isPermanentCategory.
export const CATEGORY_COLOR_BY_NAME = {
  Jersey: 'tomato',
  'Top/cardigan': 'pine',
  Bolso: 'cobalt',
  Accesorio: 'mango',
}

// Los 4 colores de categoría — y SOLO estos — son elegibles en el selector
// de categorías custom. Lima, lavanda, tinta y hueso están reservados a
// otros roles (CTA único, estado "pausado", texto/base) y nunca se ofrecen
// aquí, aunque técnicamente existan como tokens del sistema.
export const CATEGORY_COLOR_KEYS = ['tomato', 'cobalt', 'mango', 'pine']

// Texto legible sobre cada color sólido cuando se usa como fondo PLENO
// (`bg`/`text` — barra de progreso, accent del slider), y el color puro
// como acento de texto (`hueText`) para resaltar un dato "protagonista"
// (regla 2 de design-tokens.css) sobre fondos neutros. `tag` es el
// tratamiento correcto para CHIPS/etiquetas de categoría: fondo tintado al
// 12% + texto en color pleno, igual para las 4 categorías — sin
// excepciones de fondo. Tomato, pine y mango, sobre su propio tinte, usan
// la variante oscurecida (tomato-deep/pine-deep/mango-deep, ver
// design-tokens.css) porque el matiz base no pasa AA a este tamaño; cobalt
// ya es oscuro y no la necesita. `accent` es la clase para accent-color
// (ej. el <input type="range"> de progreso). `ring` es el anillo interior
// de 2px en el matiz BASE (no el -deep) que marca selección en chips
// multi-select (ver FilterPanel) — el tinte de fondo se mantiene igual
// estés seleccionado o no; solo el anillo indica el estado.
export const CATEGORY_COLOR_META = {
  tomato: {
    bg: 'bg-tomato',
    text: 'text-ink',
    tag: 'bg-tomato/12 text-tomato-deep',
    accent: 'accent-tomato',
    hueText: 'text-tomato',
    ring: 'ring-tomato',
  },
  cobalt: {
    bg: 'bg-cobalt',
    text: 'text-bone',
    tag: 'bg-cobalt/12 text-cobalt',
    accent: 'accent-cobalt',
    hueText: 'text-cobalt',
    ring: 'ring-cobalt',
  },
  mango: {
    bg: 'bg-mango',
    text: 'text-ink',
    tag: 'bg-mango/12 text-mango-deep',
    accent: 'accent-mango',
    hueText: 'text-mango',
    ring: 'ring-mango',
  },
  pine: {
    bg: 'bg-pine',
    text: 'text-ink',
    tag: 'bg-pine/12 text-pine-deep',
    accent: 'accent-pine',
    hueText: 'text-pine',
    ring: 'ring-pine',
  },
}

// `pieceType`: { label, color? }. `color` es la única fuente de verdad,
// para las 4 de fábrica igual que para cualquier custom — ver decisión
// "Categorías de fábrica pasan a color editable". null → tratamiento
// neutro (sin color).
export function getCategoryColor(pieceType) {
  if (!pieceType) return null
  const colorKey = pieceType.color
  return colorKey ? CATEGORY_COLOR_META[colorKey] : null
}

// Categoría permanente = no se puede borrar ni renombrar (las 4 de
// fábrica). Ya NO implica color fijo — eso se decidió aparte, ver arriba.
export function isPermanentCategory(pieceTypeLabel) {
  return Boolean(CATEGORY_COLOR_BY_NAME[pieceTypeLabel])
}

// Mismo criterio de resolución que getCategoryColor, pero devuelve la
// CLAVE (tomato/cobalt/mango/pine) en vez del objeto de clases —
// necesaria donde hace falta componer utilidades Tailwind dinámicas
// (p. ej. `bg-tomato/16`) que CATEGORY_COLOR_META no expone directamente
// (handoff `design_handoff_p3_tarjetas_compartir`).
export function getCategoryColorKey(pieceType) {
  return pieceType?.color || null
}
