// `fields` determina qué campos tiene sentido pedir para cada tipo de
// material (p. ej. las agujas no tienen "color"). `unit` es la palabra
// que acompaña a la cantidad en la lista ("4 ovillos", "1 ud") — solo se
// usa para los tipos que de verdad muestran cantidad.
export const MATERIAL_TYPE_META = {
  hilo: { label: 'Hilo/Lana', fields: ['brand', 'color', 'colorReference', 'gramsPerSkein', 'quantity', 'price'], unit: 'ovillos' },
  agujas: { label: 'Agujas', fields: ['brand', 'quantity', 'price'], unit: 'ud' },
  ganchillo: { label: 'Ganchillo', fields: ['brand', 'quantity', 'price'], unit: 'ud' },
  tijeras: { label: 'Tijeras', fields: ['brand', 'price'] },
  marcadores: { label: 'Marcadores de punto', fields: ['quantity', 'price'], unit: 'uds' },
  otro: { label: 'Otro', fields: ['brand', 'color', 'colorReference', 'quantity', 'price'], unit: 'uds' },
}

export const MATERIAL_TYPES = Object.keys(MATERIAL_TYPE_META)
