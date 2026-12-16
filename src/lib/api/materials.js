import { supabase } from '../supabaseClient'

function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    type: row.type ?? 'otro',
    brand: row.brand ?? '',
    color: row.color ?? '',
    colorReference: row.color_reference ?? '',
    gramsPerSkein: row.grams_per_skein ?? null,
    quantity: row.quantity ?? null,
    price: row.price ?? null,
    acquired: row.acquired ?? false,
    createdAt: row.created_at,
  }
}

// `acquired` solo se incluye si viene explícito en `values` — el toggle
// de la lista sigue pasando por setMaterialAcquired más abajo (un update
// mínimo), pero el formulario completo nuevo (Nuevo/Editar material, con
// el checkbox "Ya lo tengo" integrado) sí lo manda aquí junto al resto.
function toRow(values) {
  const row = {
    name: values.name,
    type: values.type ?? 'otro',
    brand: values.brand ?? '',
    color: values.color ?? '',
    color_reference: values.colorReference ?? '',
    grams_per_skein: values.gramsPerSkein ?? null,
    quantity: values.quantity ?? null,
    price: values.price ?? null,
  }
  if (values.acquired !== undefined) row.acquired = values.acquired
  return row
}

export async function fetchMaterials(projectId) {
  const { data, error } = await supabase
    .from('materials')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data.map(fromRow)
}

export async function createMaterial(projectId, values) {
  const { data, error } = await supabase
    .from('materials')
    .insert({ project_id: projectId, ...toRow(values) })
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function updateMaterial(id, values) {
  const { data, error } = await supabase
    .from('materials')
    .update(toRow(values))
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

export async function deleteMaterial(id) {
  const { error } = await supabase.from('materials').delete().eq('id', id)
  if (error) throw error
}

// Update dedicado (no pasa por toRow, que asume que vienen todos los
// campos del formulario) — togglear "conseguido" no debe pisar
// nombre/tipo/marca/etc. con lo que sea que traiga `values` en ese momento.
export async function setMaterialAcquired(id, acquired) {
  const { data, error } = await supabase
    .from('materials')
    .update({ acquired })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}
