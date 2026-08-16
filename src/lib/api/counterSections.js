import { supabase } from '../supabaseClient'

// Checkpoints "Guardar sección" del Contador (P3): cada fila es un tramo
// cerrado {from, to} sobre la cuenta continua de projects.currentCount —
// no contadores independientes, ver nota en supabase/schema.sql.
function fromRow(row) {
  return {
    id: row.id,
    from: row.from_count,
    to: row.to_count,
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
