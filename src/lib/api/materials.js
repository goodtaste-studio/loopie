import { supabase } from '../supabaseClient'

function fromRow(row) {
  return {
    id: row.id,
    name: row.name,
    type: row.type ?? 'otro',
    brand: row.brand ?? '',
    color: row.color ?? '',
    quantity: row.quantity ?? '',
    price: row.price ?? '',
    createdAt: row.created_at,
  }
}

function toRow(values) {
  return {
    name: values.name,
    type: values.type ?? 'otro',
    brand: values.brand ?? '',
    color: values.color ?? '',
    quantity: values.quantity ?? '',
    price: values.price ?? '',
  }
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
