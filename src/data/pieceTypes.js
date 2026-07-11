// Nombres sembrados en `custom_categories` la primera vez que un usuario
// nuevo entra a la app (ver src/hooks/usePieceTypes.js). A partir de ahí
// viven enteramente en Supabase, sin distinción entre "por defecto" y
// "personalizada": la usuaria puede eliminar cualquiera.
export const DEFAULT_PIECE_TYPE_NAMES = [
  'Bufanda',
  'Gorro',
  'Suéter',
  'Manta',
  'Amigurumi',
]
