import { supabase } from '../supabaseClient'

// Checkpoints "Guardar sección" del Contador (P3): cada fila es un tramo
// cerrado {from, to} sobre la cuenta continua de projects.currentCount —
// no contadores independientes, ver nota en supabase/schema.sql.
function fromRow(row) {
  return {
    id: row.id,
    from: row.from_count,
    to: row.to_count,
    name: row.name ?? null,
    createdAt: row.created_at,
  }
}

export async function fetchCounterSections(projectId) {
  const { data, error } = await supabase
    .from('counter_sections')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data.map(fromRow)
}

export async function createCounterSection(projectId, { from, to }) {
  const { data, error } = await supabase
    .from('counter_sections')
    .insert({ project_id: projectId, from_count: from, to_count: to })
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}

// Reiniciar el contador (ver confirmReset en CounterPage.jsx) borra todas
// las secciones: sus rangos {from, to} quedan incoherentes en cuanto la
// cuenta vuelve a 0.
export async function deleteCounterSections(projectId) {
  const { error } = await supabase
    .from('counter_sections')
    .delete()
    .eq('project_id', projectId)
  if (error) throw error
}

// Borra una sola sección (icono de papelera en la lista del Contador) —
// distinto de deleteCounterSections (plural), que borra todas de golpe al
// Reiniciar. Los números mostrados en la lista no se guardan en la fila:
// se recalculan por posición al renderizar, así que al borrar una el resto
// se renumera solo, sin dejar huecos.
export async function deleteCounterSection(id) {
  const { error } = await supabase.from('counter_sections').delete().eq('id', id)
  if (error) throw error
}

// Renombrar una sección guardada ("Manga", "Cuello"...) — update dedicado
// y mínimo, no toca from_count/to_count. `name` vacío/null vuelve a
// mostrar el "Sección {n}" genérico calculado por posición.
export async function renameCounterSection(id, name) {
  const { data, error } = await supabase
    .from('counter_sections')
    .update({ name })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return fromRow(data)
}
