// `fields` determina qué campos tiene sentido pedir para cada tipo de
// material (p. ej. las agujas no tienen "color").
export const MATERIAL_TYPE_META = {
  hilo: { label: 'Hilo/Lana', fields: ['brand', 'color', 'quantity', 'price'] },
  agujas: { label: 'Agujas', fields: ['brand', 'quantity', 'price'] },
  ganchillo: { label: 'Ganchillo', fields: ['brand', 'quantity', 'price'] },
  tijeras: { label: 'Tijeras', fields: ['brand', 'price'] },
  marcadores: { label: 'Marcadores de punto', fields: ['quantity', 'price'] },
  otro: { label: 'Otro', fields: ['brand', 'color', 'quantity', 'price'] },
}

export const MATERIAL_TYPES = Object.keys(MATERIAL_TYPE_META)
